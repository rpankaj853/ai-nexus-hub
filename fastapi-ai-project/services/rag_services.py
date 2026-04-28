import json
import os
import re
import uuid
from hashlib import sha256
from io import BytesIO
from pathlib import Path
from typing import AsyncGenerator, Optional

from dotenv import load_dotenv
from fastapi import HTTPException, UploadFile, status

load_dotenv()

EMBEDDING_MODEL_NAME = os.getenv(
    "HUGGINGFACE_EMBEDDING_MODEL", "sentence-transformers/all-MiniLM-L6-v2"
)
HUGGINGFACE_TOKEN = os.getenv("HUGGINGFACEHUB_API_TOKEN") or os.getenv("HF_TOKEN")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")
CHROMA_DB_DIR = Path(__file__).resolve().parent / "chroma_db"
CHROMA_COLLECTION_NAME = "rag_chroma_documents"
CHUNK_SIZE = 1000
CHUNK_OVERLAP = 200
DEFAULT_TOP_K = 4

_embedding_model = None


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

    try:
        from sentence_transformers import SentenceTransformer
    except ImportError:
        _missing_package_error("sentence-transformers")

    if HUGGINGFACE_TOKEN:
        _embedding_model = SentenceTransformer(
            EMBEDDING_MODEL_NAME,
            token=HUGGINGFACE_TOKEN,
        )
    else:
        _embedding_model = SentenceTransformer(EMBEDDING_MODEL_NAME)

    return _embedding_model


def create_embeddings(texts: list[str]):
    """Convert text chunks into normalized embedding vectors."""
    model = get_embedding_model()
    embeddings = model.encode(
        texts,
        normalize_embeddings=True,
        show_progress_bar=False,
    ).tolist()
    return embeddings


async def extract_text_from_upload(file: UploadFile):
    """Read uploaded PDF bytes and return extracted text plus a source name."""
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF uploads are supported.",
        )

    file_bytes = await file.read()
    text = extract_text_from_pdf_bytes(file_bytes)
    return text, file.filename


def extract_text_from_pdf_bytes(file_bytes: bytes):
    """Extract readable text from PDF bytes using pypdf."""
    try:
        from pypdf import PdfReader
    except ImportError:
        _missing_package_error("pypdf")

    reader = PdfReader(BytesIO(file_bytes))
    pages = [page.extract_text() or "" for page in reader.pages]
    text = "\n".join(pages).strip()
    return text


def extract_text_from_url(url: str):
    """Load a web page URL with LangChain WebBaseLoader."""
    try:
        from langchain_community.document_loaders import WebBaseLoader
    except ImportError:
        _missing_package_error("langchain-community")

    try:
        documents = WebBaseLoader(url).load()
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not load URL: {url}",
        ) from exc

    text_content = "\n".join(document.page_content for document in documents)
    return text_content.strip(), url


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


def build_source_key(owner_id: int, source: str, chunks: list[str]):
    """Create a stable key for the current owner/source/content."""
    source_fingerprint = sha256("".join(chunks).encode("utf-8")).hexdigest()
    return f"{owner_id}:{source}:{source_fingerprint}"


def deduplicate_sources(sources: list[dict]):
    """Remove repeated retrieved chunks while preserving result order."""
    unique_sources = []
    seen_texts = set()
    for source in sources:
        text = source["text"]
        if text in seen_texts:
            continue
        seen_texts.add(text)
        unique_sources.append(source)
    return unique_sources


def save_and_search_chromadb(
    owner_id: int,
    source: str,
    source_key: str,
    chunks: list[str],
    embeddings: list[list[float]],
    question_embedding: list[float],
    top_k: int,
):
    """Store chunks in a local ChromaDB collection and return nearest matches."""
    try:
        import chromadb
    except ImportError:
        _missing_package_error("chromadb")

    CHROMA_DB_DIR.mkdir(exist_ok=True)
    client = chromadb.PersistentClient(path=str(CHROMA_DB_DIR))
    collection = client.get_or_create_collection(name=CHROMA_COLLECTION_NAME)

    collection.delete(where={"source_key": source_key})

    document_id = str(uuid.uuid4())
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
            }
            for _ in chunks
        ],
    )

    query_result = collection.query(
        query_embeddings=[question_embedding],
        n_results=top_k,
        where={"source_key": source_key},
        include=["documents", "metadatas"],
    )

    documents = query_result.get("documents", [[]])[0]
    metadatas = query_result.get("metadatas", [[]])[0]

    sources = [
        {"source": metadata["source"], "text": document}
        for document, metadata in zip(documents, metadatas)
    ]
    return deduplicate_sources(sources)


def build_context(sources: list[dict]):
    """Format retrieved ChromaDB chunks as numbered context for the LLM."""
    return "\n\n".join(
        f"Source {index} ({source['source']}):\n{source['text']}"
        for index, source in enumerate(sources, start=1)
    )


async def stream_openai_answer(question: str, sources: list[dict]) -> AsyncGenerator[str, None]:
    """Stream OpenAI answer tokens as SSE data lines."""
    if not sources:
        yield f"data: {json.dumps({'type': 'token', 'content': 'No relevant context was found for this question.'})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"
        return

    if not OPENAI_API_KEY:
        yield f"data: {json.dumps({'type': 'error', 'content': 'OPENAI_API_KEY is missing. Please check the server configuration.'})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"
        return

    try:
        from openai import OpenAI
    except ImportError:
        yield f"data: {json.dumps({'type': 'error', 'content': 'openai package is not installed.'})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"
        return

    context = build_context(sources)
    client = OpenAI(api_key=OPENAI_API_KEY)

    try:
        with client.responses.stream(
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
                    "content": f"Question: {question}\n\nContext:\n{context}",
                },
            ],
        ) as stream:
            for event in stream:
                if event.type == "response.output_text.delta":
                    yield f"data: {json.dumps({'type': 'token', 'content': event.delta})}\n\n"
    except Exception as exc:
        err_msg = str(exc)
        if "401" in err_msg or "invalid_api_key" in err_msg or "AuthenticationError" in type(exc).__name__:
            content = "OpenAI API key is invalid or missing. Please check the OPENAI_API_KEY environment variable."
        else:
            content = "OpenAI answer generation failed. Please try again."
        yield f"data: {json.dumps({'type': 'error', 'content': content})}\n\n"
        yield f"data: {json.dumps({'type': 'done'})}\n\n"
        return

    yield f"data: {json.dumps({'type': 'done'})}\n\n"


async def run_rag_pipeline_stream(
    owner_id: int,
    question: str,
    file: Optional[UploadFile] = None,
    url: Optional[str] = None,
    top_k: int = DEFAULT_TOP_K,
) -> AsyncGenerator[str, None]:
    """Run full RAG pipeline and yield SSE events: metadata, answer tokens, done."""
    if not file and not url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload a PDF file or provide a URL.",
        )

    if file and url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide either a PDF file or a URL, not both.",
        )

    if file:
        text_content, source = await extract_text_from_upload(file)
    else:
        text_content, source = extract_text_from_url(url)

    chunks = split_text_into_chunks(text_content)
    source_key = build_source_key(owner_id, source, chunks)
    chunk_embeddings = create_embeddings(chunks)
    question_embedding = create_embeddings([question])[0]

    sources = save_and_search_chromadb(
        owner_id=owner_id,
        source=source,
        source_key=source_key,
        chunks=chunks,
        embeddings=chunk_embeddings,
        question_embedding=question_embedding,
        top_k=top_k,
    )

    yield f"data: {json.dumps({'type': 'metadata', 'question': question, 'sources': sources})}\n\n"

    async for chunk in stream_openai_answer(question, sources):
        yield chunk
