import json
import os
import uuid
from datetime import datetime, timezone
from typing import AsyncGenerator, Optional

from dotenv import load_dotenv
from fastapi import HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from fastapi.concurrency import run_in_threadpool

from models.chatraze_model import ChatrazeConversation, ChatrazeDocument, ChatrazeMessage
from services.rag_services import (
    create_embeddings,
    extract_text_from_pdf_bytes,
    get_async_openai_client,
    get_chroma_collection,
    hybrid_search,
    read_pdf_upload,
    split_text_into_chunks,
)

load_dotenv()

OPENAI_API_KEY = os.getenv("OPENAI_API_KEY")
OPENAI_MODEL = os.getenv("OPENAI_MODEL", "gpt-4o-mini")

# ~15k tokens threshold — trigger compact when total chars exceed this
COMPACT_THRESHOLD_CHARS = 60_000
# Keep the last N messages untouched during compaction
COMPACT_KEEP_RECENT = 4


def _now_iso():
    return datetime.now(timezone.utc).isoformat()


def _estimate_tokens(text: str) -> int:
    return max(1, len(text) // 4)


# ── Conversation CRUD ────────────────────────────────────────────────────────

def list_conversations(db: Session, user_id: int) -> list[ChatrazeConversation]:
    return (
        db.query(ChatrazeConversation)
        .filter(ChatrazeConversation.user_id == user_id)
        .order_by(ChatrazeConversation.updated_at.desc())
        .all()
    )


def get_conversation(db: Session, conv_id: str, user_id: int) -> ChatrazeConversation:
    conv = (
        db.query(ChatrazeConversation)
        .filter(
            ChatrazeConversation.id == conv_id,
            ChatrazeConversation.user_id == user_id,
        )
        .first()
    )
    if not conv:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Conversation not found.")
    return conv


def create_conversation(db: Session, user_id: int, title: str = "New Chat") -> ChatrazeConversation:
    conv = ChatrazeConversation(user_id=user_id, title=title)
    db.add(conv)
    db.commit()
    db.refresh(conv)
    return conv


def delete_conversation(db: Session, conv_id: str, user_id: int) -> None:
    conv = get_conversation(db, conv_id, user_id)
    db.delete(conv)
    db.commit()
    # Remove the conversation's vectors too, otherwise they accumulate forever.
    try:
        get_chroma_collection().delete(where={"namespace": f"chatraze_{conv_id}"})
    except Exception:
        pass


def rename_conversation(db: Session, conv_id: str, user_id: int, title: str) -> ChatrazeConversation:
    conv = get_conversation(db, conv_id, user_id)
    conv.title = title[:100]
    conv.updated_at = _now_iso()
    db.commit()
    db.refresh(conv)
    return conv


# ── Message helpers ──────────────────────────────────────────────────────────

def _save_message(db: Session, conv_id: str, role: str, content: str, is_summary: bool = False) -> ChatrazeMessage:
    msg = ChatrazeMessage(
        conversation_id=conv_id,
        role=role,
        content=content,
        is_summary=is_summary,
        token_count=_estimate_tokens(content),
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


def _touch_conversation(db: Session, conv_id: str) -> None:
    db.query(ChatrazeConversation).filter(ChatrazeConversation.id == conv_id).update(
        {"updated_at": _now_iso()}
    )
    db.commit()


# ── Auto-compact ─────────────────────────────────────────────────────────────

def _get_openai_client():
    if not OPENAI_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="OPENAI_API_KEY is missing.",
        )
    return get_async_openai_client()


def _should_compact(messages: list[ChatrazeMessage]) -> bool:
    total = sum(m.token_count for m in messages)
    return total > COMPACT_THRESHOLD_CHARS // 4  # token threshold (chars/4)


async def _compact_conversation(db: Session, conv: ChatrazeConversation, messages: list[ChatrazeMessage]) -> None:
    if len(messages) <= COMPACT_KEEP_RECENT:
        return

    to_compact = messages[:-COMPACT_KEEP_RECENT]
    recent = messages[-COMPACT_KEEP_RECENT:]

    history_text = "\n".join(
        f"{m.role.upper()}: {m.content}" for m in to_compact if not m.is_summary
    )
    if not history_text.strip():
        return

    client = _get_openai_client()
    try:
        resp = await client.chat.completions.create(
            model=OPENAI_MODEL,
            messages=[
                {
                    "role": "system",
                    "content": (
                        "Summarize the following conversation history concisely. "
                        "Preserve key facts, decisions, and context the user would need "
                        "to continue the conversation. Write in third person."
                    ),
                },
                {"role": "user", "content": history_text},
            ],
            max_tokens=800,
        )
        summary_text = resp.choices[0].message.content or ""
    except Exception:
        return

    for msg in to_compact:
        db.delete(msg)

    summary_msg = ChatrazeMessage(
        conversation_id=conv.id,
        role="system",
        content=f"[Earlier conversation summary]: {summary_text}",
        is_summary=True,
        token_count=_estimate_tokens(summary_text),
        created_at=to_compact[0].created_at,
    )
    db.add(summary_msg)
    conv.is_compacted = True
    conv.updated_at = _now_iso()
    db.commit()


# ── RAG helpers ──────────────────────────────────────────────────────────────

def _index_document_sync(conv_id: str, filename: str, file_bytes: bytes) -> None:
    """Blocking: extract, embed and store a PDF under this conversation's namespace."""
    text = extract_text_from_pdf_bytes(file_bytes)
    chunks = split_text_into_chunks(text)
    embeddings = create_embeddings(chunks)

    namespace = f"chatraze_{conv_id}"
    collection = get_chroma_collection()
    collection.delete(where={"namespace": namespace})

    doc_id = str(uuid.uuid4())
    collection.add(
        ids=[f"{doc_id}-{i}" for i in range(len(chunks))],
        documents=chunks,
        embeddings=embeddings,
        metadatas=[{"namespace": namespace, "source": filename} for _ in chunks],
    )


async def save_conversation_document(
    db: Session,
    conv_id: str,
    user_id: int,
    file: UploadFile,
) -> dict:
    conv = get_conversation(db, conv_id, user_id)
    file_bytes, filename = await read_pdf_upload(file)

    await run_in_threadpool(_index_document_sync, conv_id, filename, file_bytes)

    db.query(ChatrazeDocument).filter(ChatrazeDocument.conversation_id == conv_id).delete()
    db.add(
        ChatrazeDocument(
            conversation_id=conv.id,
            filename=filename,
            chroma_namespace=f"chatraze_{conv_id}",
        )
    )
    db.commit()

    return {"filename": filename}


def _retrieve_rag_context(conv_id: str, question: str) -> str:
    """Blocking hybrid (vector + BM25) retrieval over this conversation's document."""
    try:
        collection = get_chroma_collection()
        question_embedding = create_embeddings([question])[0]
        sources = hybrid_search(
            collection,
            where={"namespace": f"chatraze_{conv_id}"},
            question=question,
            question_embedding=question_embedding,
            top_k=4,
        )
        return "\n\n".join(
            f"[Document excerpt {i + 1}]: {s['text']}" for i, s in enumerate(sources)
        )
    except Exception:
        return ""


# ── Main streaming chat ──────────────────────────────────────────────────────

async def stream_chat(
    db: Session,
    conv: ChatrazeConversation,
    user_message: str,
) -> AsyncGenerator[str, None]:
    messages = conv.messages  # already ordered by created_at via relationship

    # Save user message
    _save_message(db, str(conv.id), "user", user_message)
    _touch_conversation(db, str(conv.id))

    # Build OpenAI message history
    history = []
    for m in messages:
        history.append({"role": m.role, "content": m.content})

    # RAG context injection if conversation has a document
    rag_context = ""
    if conv.documents:
        rag_context = await run_in_threadpool(_retrieve_rag_context, str(conv.id), user_message)

    system_prompt = (
        "You are Chatraze, a helpful AI assistant. "
        "Answer clearly and concisely. Use markdown formatting when helpful."
    )
    if rag_context:
        system_prompt += (
            "\n\nThe user has uploaded a document. Use the following excerpts to help answer:\n\n"
            + rag_context
        )

    openai_messages = [{"role": "system", "content": system_prompt}]
    openai_messages.extend(history)
    openai_messages.append({"role": "user", "content": user_message})

    # Validate key and build client before any yield so we can still raise
    # a proper HTTP error if the key is missing entirely.
    client = _get_openai_client()
    full_response = ""
    stream_error: str | None = None

    try:
        stream = await client.chat.completions.create(
            model=OPENAI_MODEL,
            messages=openai_messages,
            stream=True,
        )
        async with stream:
            async for chunk in stream:
                delta = chunk.choices[0].delta.content if chunk.choices else None
                if delta:
                    full_response += delta
                    yield f"data: {json.dumps({'type': 'token', 'content': delta})}\n\n"
    except Exception as exc:
        # Cannot raise HTTPException once streaming has started — yield an error event instead.
        err_msg = str(exc)
        if "401" in err_msg or "invalid_api_key" in err_msg or "AuthenticationError" in type(exc).__name__:
            stream_error = "OpenAI API key is invalid or missing. Please check the OPENAI_API_KEY environment variable."
        else:
            stream_error = "OpenAI request failed. Please try again."
        yield f"data: {json.dumps({'type': 'error', 'content': stream_error})}\n\n"
        yield f"data: {json.dumps({'type': 'done', 'title': conv.title, 'is_compacted': conv.is_compacted})}\n\n"
        return

    # Save assistant message only if we got a response
    if full_response:
        _save_message(db, str(conv.id), "assistant", full_response)

    # Auto-set title from first user message
    if conv.title == "New Chat" and user_message:
        conv.title = user_message[:60].strip()
        db.commit()

    # Trigger compaction if needed
    db.refresh(conv)
    all_messages = (
        db.query(ChatrazeMessage)
        .filter(ChatrazeMessage.conversation_id == conv.id)
        .order_by(ChatrazeMessage.created_at)
        .all()
    )
    if _should_compact(all_messages):
        await _compact_conversation(db, conv, all_messages)
        yield f"data: {json.dumps({'type': 'compacted'})}\n\n"

    yield f"data: {json.dumps({'type': 'done', 'title': conv.title, 'is_compacted': conv.is_compacted})}\n\n"
