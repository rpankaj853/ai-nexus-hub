from fastapi import APIRouter, Depends, Header, HTTPException, Request, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from api.v1.endpoints.user_endpoint import get_current_user
from database import SessionLocal
from services.payment_services import create_checkout_session, handle_webhook_event

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class CheckoutRequest(BaseModel):
    plan: str  # "premium" or "elite"


@router.post("/create-checkout-session")
def create_checkout_session_api(
    body: CheckoutRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    url = create_checkout_session(db, current_user, body.plan)
    return {"url": url}


@router.post("/webhook", status_code=status.HTTP_200_OK)
async def stripe_webhook(
    request: Request,
    stripe_signature: str = Header(None, alias="stripe-signature"),
    db: Session = Depends(get_db),
):
    payload = await request.body()
    if not stripe_signature:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Missing Stripe-Signature header.",
        )
    handle_webhook_event(payload, stripe_signature, db)
    return {"received": True}
