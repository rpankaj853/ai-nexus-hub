from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from api.v1.endpoints.user_endpoint import get_current_user
from database import SessionLocal
from models.chatraze_model import ChatrazeConversation, ChatrazeMessage
from models.user_model import PLAN_LIMITS
from services.auth_services import check_and_increment_usage
from services.chatraze_services import (
    create_conversation,
    delete_conversation,
    get_conversation,
    list_conversations,
    rename_conversation,
    save_conversation_document,
    stream_chat,
)

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def _conv_to_dict(conv: ChatrazeConversation) -> dict:
    return {
        "id": str(conv.id),
        "title": conv.title,
        "is_compacted": conv.is_compacted,
        "created_at": conv.created_at,
        "updated_at": conv.updated_at,
    }


def _msg_to_dict(msg: ChatrazeMessage) -> dict:
    return {
        "id": str(msg.id),
        "role": msg.role,
        "content": msg.content,
        "is_summary": msg.is_summary,
        "created_at": msg.created_at,
    }


# ── Conversation CRUD ────────────────────────────────────────────────────────

@router.get("/conversations")
def list_convs(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    convs = list_conversations(db, current_user.id)
    return [_conv_to_dict(c) for c in convs]


@router.post("/conversations", status_code=status.HTTP_201_CREATED)
def create_conv(current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    conv = create_conversation(db, current_user.id)
    return _conv_to_dict(conv)


@router.get("/conversations/{conv_id}")
def get_conv(conv_id: str, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    conv = get_conversation(db, conv_id, current_user.id)
    return {
        **_conv_to_dict(conv),
        "messages": [_msg_to_dict(m) for m in conv.messages],
        "document": conv.documents[0].filename if conv.documents else None,
    }


@router.delete("/conversations/{conv_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_conv(conv_id: str, current_user=Depends(get_current_user), db: Session = Depends(get_db)):
    delete_conversation(db, conv_id, current_user.id)


@router.patch("/conversations/{conv_id}")
def rename_conv(
    conv_id: str,
    title: str = Form(...),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = rename_conversation(db, conv_id, current_user.id, title)
    return _conv_to_dict(conv)


# ── Document upload ──────────────────────────────────────────────────────────

@router.post("/conversations/{conv_id}/documents")
async def upload_document(
    conv_id: str,
    file: UploadFile = File(...),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = await save_conversation_document(db, conv_id, current_user.id, file)
    return result


# ── Streaming chat ───────────────────────────────────────────────────────────

@router.post("/conversations/{conv_id}/chat")
async def chat(
    conv_id: str,
    message: str = Form(...),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not message.strip():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Message cannot be empty.")

    if not check_and_increment_usage(db, current_user):
        limit = PLAN_LIMITS.get(current_user.plan, 0)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "limit_exceeded": True,
                "message": f"Daily limit of {limit} messages reached for your '{current_user.plan}' plan. Upgrade to continue.",
            },
        )

    conv = get_conversation(db, conv_id, current_user.id)

    return StreamingResponse(
        stream_chat(db, conv, message.strip()),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
