from fastapi import APIRouter, Depends, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from api.v1.endpoints.user_endpoint import get_current_user
from database import SessionLocal
from services.payment_services import create_order, verify_and_upgrade

router = APIRouter()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


class OrderRequest(BaseModel):
    plan: str


class VerifyRequest(BaseModel):
    razorpay_payment_id: str
    razorpay_order_id: str
    razorpay_signature: str
    plan: str


@router.post("/create-order", status_code=status.HTTP_200_OK)
def create_order_api(
    body: OrderRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return create_order(current_user, body.plan)


@router.post("/cancel-plan", status_code=status.HTTP_200_OK)
def cancel_plan_api(
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    db_user = db.query(current_user.__class__).filter(current_user.__class__.id == current_user.id).first()
    if db_user:
        db_user.plan = "free"
        db.commit()
    return {"message": "Plan cancelled. You are now on the Free plan.", "plan": "free"}


@router.post("/verify-payment", status_code=status.HTTP_200_OK)
def verify_payment_api(
    body: VerifyRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    verify_and_upgrade(
        db,
        current_user,
        body.razorpay_payment_id,
        body.razorpay_order_id,
        body.razorpay_signature,
        body.plan,
    )
    return {"message": "Payment verified successfully.", "plan": body.plan}
