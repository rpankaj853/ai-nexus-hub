from enum import Enum
from typing import Optional

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from api.v1.endpoints.user_endpoint import get_current_user
from database import SessionLocal
from models.user_model import PLAN_LIMITS
from services.auth_services import check_and_increment_usage
from services.rag_services import run_rag_pipeline_stream

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class RagSourceType(str, Enum):
    pdf = "pdf"
    url = "url"


@router.post("/ask")
async def ask_rag_api(
    question: str = Form(...),
    source_type: RagSourceType = Form(...),
    url: Optional[str] = Form(None),
    file: Optional[UploadFile] = File(None),
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if source_type == RagSourceType.pdf and not file:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Upload a PDF file when source_type is 'pdf'.",
        )

    if source_type == RagSourceType.url and not url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide a URL when source_type is 'url'.",
        )

    if source_type == RagSourceType.pdf and url:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Do not provide a URL when source_type is 'pdf'.",
        )

    if source_type == RagSourceType.url and file:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Do not upload a file when source_type is 'url'.",
        )

    if not check_and_increment_usage(db, current_user):
        limit = PLAN_LIMITS.get(current_user.plan, 0)
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail={
                "limit_exceeded": True,
                "message": f"Daily query limit of {limit} reached for your '{current_user.plan}' plan. Upgrade to ask more questions.",
            },
        )

    return StreamingResponse(
        run_rag_pipeline_stream(
            owner_id=current_user.id,
            question=question,
            file=file,
            url=url,
        ),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
