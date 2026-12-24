import ipaddress
import json
import os
import re
import socket
import threading
import time
import uuid
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from typing import AsyncGenerator, Optional
from urllib.parse import urlparse

from dotenv import load_dotenv
from fastapi import HTTPException, UploadFile, status
from fastapi.concurrency import run_in_threadpool

load_dotenv()

EMBEDDING_MODEL_NAME = os.getenv(
    "HUGGINGFACE_EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"
)
HUGGINGFACE_TOKEN = os.getenv("HUGGINGFACEHUB_API_TOKEN") or os.getenv("HF_TOKEN")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
# Point CHROMA_DB_DIR at a Railway Volume mount (e.g. /data/chroma) so vectors survive redeploys.
CHROMA_DB_DIR = Path(
    os.getenv("CHROMA_DB_DIR") or Path(__file__).resolve().parent / "chroma_db"
)
CHROMA_COLLECTION_NAME = "rag_chroma_documents"
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200
DEFAULT_TOP_K = 4
RRF_K = 60  # reciprocal-rank-fusion constant
MAX_UPLOAD_BYTES = int(os.getenv("MAX_UPLOAD_MB", "10")) * 1024 * 1024
URL_CACHE_SECONDS = 60 * 60  # re-fetch a URL after an hour; PDFs are cached by content hash

_embedding_model = None
_embedding_lock = threading.Lock()
_chroma_collection = None
_chroma_lock = threading.Lock()


# ── Shared singletons ────────────────────────────────────────────────────────

def _missing_package_error(package_name: str):
    raise HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail=(
            f"Missing dependency: {package_name}. "
            f"Install project RAG dependencies from requirements.txt."
        ),
    )


def get_embedding_model():
    """Load the Hugging Face sentence-transformer model once and reuse it."""
    global _embedding_model
    if _embedding_model:
        return _embedding_model

    with _embedding_lock:
        if _embedding_model:
            return _embedding_model

        try:
            from sentence_transformers import SentenceTransformer
        except ImportError:
            _missing_package_error("sentence-transformers")

        if HUGGINGFACE_TOKEN:
            _embedding_model = SentenceTransformer(
                EMBEDDING_MODEL_NAME, token=HUGGINGFACE_TOKEN
            )
        else:
            _embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)

    return _embedding_model


def preload_embedding_model_in_background():
    """Warm the model on startup without delaying the server from accepting traffic."""
    threading.Thread(target=get_embedding_model, daemon=True).start()


def get_chroma_collection():
    """Open the persistent Chroma collection once per process and reuse it."""
    global _chroma_collection
    if _chroma_collection is not None:
        return _chroma_collection

    with _chroma_lock:
        if _chroma_collection is not None:
            return _chroma_collection

        try:
            import chromadb
        except ImportError:
            _missing_package_error("chromadb")

        CHROMA_DB_DIR.mkdir(parents=True, exist_ok=True)
        client = chromadb.PersistentClient(path=str(CHROMA_DB_DIR))
        _chroma_collection = client.get_or_create_collection(
            name=CHROMA_COLLECTION_NAME
        )

    return _chroma_collection


_openai_client = None


def get_async_openai_client():
    global _openai_client
    if _openai_client is None:
        from openai import AsyncOpenAI

        _openai_client = AsyncOpenAI(api_key=OPENAI_API_KEY)
    return _openai_client


def create_embeddings(texts: list[str]):
    """Convert text chunks into normalized embedding vectors (blocking, run in a thread)."""
    model = get_embedding_model()
    return model.encode(
        texts,
        normalize_embeddings=True,
        show_progress_bar=False,
    ).tolist()


# ── Hybrid search (vector + BM25, fused with reciprocal rank fusion) ─────────

def _tokenize_for_bm25(text: str) -> list[str]:
    return re.findall(r"\w+", text.lower())


def compute_bm25_scores(corpus: list[str], query: str) -> list[float]:
    try:
        from rank_bm25 import BM25Okapi
    except ImportError:
        return [0.0] * len(corpus)
    bm25 = BM25Okapi([_tokenize_for_bm25(c) for c in corpus])
    return bm25.get_scores(_tokenize_for_bm25(query)).tolist()


def hybrid_search(
    collection,
    where: dict,
    question: str,
    question_embedding: list[float],
    top_k: int = DEFAULT_TOP_K,
) -> list[dict]:
    """
    Rank stored chunks by fusing semantic and keyword rankings.

    Candidates come from BOTH retrievers, so an exact keyword match is found even when
    its embedding is far from the question. Returns [{"source", "text"}, ...].
    """
    stored = collection.get(where=where, include=["documents", "metadatas"])
    ids = stored.get("ids") or []
    docs = stored.get("documents") or []
    metas = stored.get("metadatas") or []
    if not ids:
        return []

    pool = min(len(ids), top_k * 3)

    vector_result = collection.query(
        query_embeddings=[question_embedding],
        n_results=pool,
        where=where,
        include=[],
    )
    vector_ranked_ids = (vector_result.get("ids") or [[]])[0]

    bm25 = compute_bm25_scores(docs, question)
    bm25_order = sorted(range(len(ids)), key=lambda i: bm25[i], reverse=True)
    bm25_ranked_ids = [ids[i] for i in bm25_order[:pool] if bm25[i] > 0]

    fused: dict[str, float] = {}
    for ranked in (vector_ranked_ids, bm25_ranked_ids):
        for rank, chunk_id in enumerate(ranked):
            fused[chunk_id] = fused.get(chunk_id, 0.0) + 1.0 / (RRF_K + rank + 1)

    by_id = {chunk_id: (doc, meta) for chunk_id, doc, meta in zip(ids, docs, metas)}
    best = sorted(fused, key=fused.get, reverse=True)[:top_k]
    return [
        {"source": by_id[i][1].get("source", ""), "text": by_id[i][0]}
        for i in best
        if i in by_id
    ]


# ── Source loading and validation ────────────────────────────────────────────

async def read_pdf_upload(file: UploadFile) -> tuple[bytes, str]:
    """Validate a PDF upload (type + size) and return its bytes and filename."""
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF uploads are supported.",
        )

    file_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(file_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"PDF is too large. Maximum size is {MAX_UPLOAD_BYTES // (1024 * 1024)} MB.",
        )
    return file_bytes, file.filename


def extract_text_from_pdf_bytes(file_bytes: bytes):
    """Extract readable text from PDF bytes using pypdf."""
    try:
        from pypdf import PdfReader
    except ImportError:
        _missing_package_error("pypdf")

    try:
        reader = PdfReader(BytesIO(file_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not read this PDF. It may be corrupted or password-protected.",
        ) from exc
    return "\n".join(pages).strip()


def validate_public_url(url: str) -> str:
    """Reject non-http(s) URLs and hosts that resolve to private/internal addresses (SSRF guard)."""
    parsed = urlparse(url.strip())
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Enter a valid http(s) URL.",
        )

    try:
        addresses = {info[4][0] for info in socket.getaddrinfo(parsed.hostname, None)}
    except socket.gaierror as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Could not resolve that URL's host.",
        ) from exc

    for address in addresses:
        ip = ipaddress.ip_address(address.split("%")[0])
        if (
            ip.is_private
            or ip.is_loopback
            or ip.is_link_local
            or ip.is_reserved
            or ip.is_multicast
            or ip.is_unspecified
        ):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="That URL points to a private or internal address.",
            )
    return url.strip()


def extract_text_from_url(url: str):
    """Load a web page URL with LangChain WebBaseLoader."""
    try:
        from langchain_community.document_loaders import WebBaseLoader
    except ImportError:
        _missing_package_error("langchain-community")

    try:
        documents = WebBaseLoader(url, requests_kwargs={"timeout": 15}).load()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not load URL: {url}",
        ) from exc

    return "\n".join(d.page_content for d in documents).strip(), url


def split_text_into_chunks(text_content: str):
    """Split large document text into overlapping chunks for retrieval."""
    clean_text = re.sub(r"\s+", " ", text_content).strip()
    if not clean_text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No readable text found in the provided source.",
        )

    chunks = []
    start = 0
    while start < len(clean_text):
        end = start + CHUNK_SIZE
        chunks.append(clean_text[start:end])
        if end >= len(clean_text):
            break
        start = max(end - CHUNK_OVERLAP, start + 1)
    return chunks


# ── Indexing (done once per document) ────────────────────────────────────────

def build_source_key(owner_id: int, fingerprint: str) -> str:
    return f"{owner_id}:{fingerprint}"


def is_indexed(collection, source_key: str, max_age_seconds: Optional[int]) -> bool:
    found = collection.get(where={"source_key": source_key}, limit=1, include=["metadatas"])
    if not found.get("ids"):
        return False
    if max_age_seconds is None:
        return True
    indexed_at = (found["metadatas"][0] or {}).get("indexed_at", 0)
    return (time.time() - indexed_at) < max_age_seconds


def index_document(
    collection,
    owner_id: int,
    source: str,
    source_key: str,
    text_content: str,
) -> None:
    """Chunk, embed and store a document, replacing any stale copy."""
    chunks = split_text_into_chunks(text_content)
    embeddings = create_embeddings(chunks)

    collection.delete(where={"source_key": source_key})

    document_id = str(uuid.uuid4())
    now = time.time()
    collection.add(
        ids=[f"{document_id}-{index}" for index in range(len(chunks))],
        documents=chunks,
        embeddings=embeddings,
        metadatas=[
            {
                "owner_id": owner_id,
                "document_id": document_id,
                "source": source,
                "source_key": source_key,
                "indexed_at": now,
            }
            for _ in chunks
        ],
    )


def prepare_and_search(
    owner_id: int,
    question: str,
    file_bytes: Optional[bytes],
    filename: Optional[str],
    url: Optional[str],
    top_k: int,
) -> list[dict]:
    """Blocking part of the pipeline (extract, embed, search). Run inside a worker thread."""
    collection = get_chroma_collection()

    if file_bytes is not None:
        source = filename
        source_key = build_source_key(owner_id, sha256(file_bytes).hexdigest())
        max_age = None  # content hash: never stale
    else:
        source = url
        source_key = build_source_key(owner_id, sha256(url.encode("utf-8")).hexdigest())
        max_age = URL_CACHE_SECONDS

    if not is_indexed(collection, source_key, max_age):
        if file_bytes is not None:
            text_content = extract_text_from_pdf_bytes(file_bytes)
        else:
            text_content, _ = extract_text_from_url(url)
        index_document(collection, owner_id, source, source_key, text_content)

    question_embedding = create_embeddings([question])[0]
    return deduplicate_sources(
        hybrid_search(
            collection,
            where={"source_key": source_key},
            question=question,
            question_embedding=question_embedding,
            top_k=top_k,
        )
    )


def deduplicate_sources(sources: list[dict]):
    """Remove repeated retrieved chunks while preserving result order."""
    unique_sources = []
    seen_texts = set()
    for source in sources:
        if source["text"] in seen_texts:
            continue
        seen_texts.add(source["text"])
        unique_sources.append(source)
    return unique_sources


# ── Answer generation ────────────────────────────────────────────────────────

def build_context(sources: list[dict]):
    """Format retrieved chunks as numbered context for the LLM."""
    return "\n\n".join(
        f"Source {index} ({source['source']}):\n{source['text']}"
        for index, source in enumerate(sources, start=1)
    )


def _sse(payload: dict) -> str:
    return f"data: {json.dumps(payload)}\n\n"


async def stream_openai_answer(question: str, sources: list[dict]) -> AsyncGenerator[str, None]:
    """Stream OpenAI answer tokens as SSE data lines without blocking the event loop."""
    if not sources:
        yield _sse({"type": "token", "content": "No relevant context was found for this question."})
        yield _sse({"type": "done"})
        return

    if not OPENAI_API_KEY:
        yield _sse({"type": "error", "content": "OPENAI_API_KEY is missing. Please check the server configuration."})
        yield _sse({"type": "done"})
        return

    try:
        client = get_async_openai_client()
        async with client.responses.stream(
            model=OPENAI_MODEL,
            input=[
                {
                    "role": "system",
                    "content": (
                        "You are a RAG assistant. Answer only from the provided "
                        "context. If the context does not contain the answer, say "
                        "that the provided document context does not include it. "
                        "Keep the answer concise and include source numbers when useful."
                    ),
                },
                {
                    "role": "user",
                    "content": f"Question: {question}\n\nContext:\n{build_context(sources)}",
                },
            ],
        ) as stream:
            async for event in stream:
                if event.type == "response.output_text.delta":
                    yield _sse({"type": "token", "content": event.delta})
    except Exception as exc:
        err_msg = str(exc)
        if "401" in err_msg or "invalid_api_key" in err_msg or "AuthenticationError" in type(exc).__name__:
            content = "OpenAI API key is invalid or missing. Please check the OPENAI_API_KEY environment variable."
        else:
            content = "OpenAI answer generation failed. Please try again."
        yield _sse({"type": "error", "content": content})

    yield _sse({"type": "done"})


async def run_rag_pipeline_stream(
    owner_id: int,
    question: str,
    file_bytes: Optional[bytes] = None,
    filename: Optional[str] = None,
    url: Optional[str] = None,
    top_k: int = DEFAULT_TOP_K,
) -> AsyncGenerator[str, None]:
    """Run the RAG pipeline and yield SSE events: metadata, answer tokens, done."""
    try:
        sources = await run_in_threadpool(
            prepare_and_search, owner_id, question, file_bytes, filename, url, top_k
        )
    except HTTPException as exc:
        yield _sse({"type": "error", "content": str(exc.detail)})
        yield _sse({"type": "done"})
        return
    except Exception:
        yield _sse({"type": "error", "content": "Could not process this document. Please try again."})
        yield _sse({"type": "done"})
        return

    yield _sse({"type": "metadata", "question": question, "sources": sources})

    async for chunk in stream_openai_answer(question, sources):
        yield chunk
