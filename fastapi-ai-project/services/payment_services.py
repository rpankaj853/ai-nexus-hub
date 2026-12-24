import hashlib
import hmac
import os
from datetime import datetime, timedelta, timezone

import razorpay
from dotenv import load_dotenv
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.user_model import User

load_dotenv()

RAZORPAY_KEY_ID = os.getenv("RAZORPAY_KEY_ID")
RAZORPAY_KEY_SECRET = os.getenv("RAZORPAY_KEY_SECRET")

PLAN_AMOUNTS = {
    "premium": int(os.getenv("RAZORPAY_PREMIUM_AMOUNT", "29900")),  # ₹299 in paise
    "elite": int(os.getenv("RAZORPAY_ELITE_AMOUNT", "59900")),      # ₹599 in paise
}


def _get_client() -> razorpay.Client:
    if not RAZORPAY_KEY_ID or not RAZORPAY_KEY_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Razorpay credentials are not configured.",
        )
    return razorpay.Client(auth=(RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET))


def create_order(user: User, plan: str) -> dict:
    if plan not in PLAN_AMOUNTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid plan '{plan}'. Choose 'premium' or 'elite'.",
        )

    client = _get_client()
    order = client.order.create({
        "amount": PLAN_AMOUNTS[plan],
        "currency": "INR",
        "notes": {
            "user_id": str(user.id),
            "plan": plan,
            "email": user.email,
        },
    })

    return {
        "order_id": order["id"],
        "amount": order["amount"],
        "currency": order["currency"],
        "key_id": RAZORPAY_KEY_ID,
        "plan": plan,
        "name": user.firstname,
        "email": user.email,
    }


def verify_and_upgrade(
    db: Session,
    user: User,
    payment_id: str,
    order_id: str,
    signature: str,
) -> str:
    """Verify the payment signature, then upgrade to the plan stored on the Razorpay order.

    The plan is read from the server-side order (created in create_order), never from the
    client, so a buyer cannot pay for Premium and claim Elite.
    """
    if not RAZORPAY_KEY_SECRET:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Razorpay credentials are not configured.",
        )

    msg = f"{order_id}|{payment_id}"
    expected = hmac.new(
        RAZORPAY_KEY_SECRET.encode("utf-8"),
        msg.encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()

    if not hmac.compare_digest(expected, signature):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid payment signature. Payment could not be verified.",
        )

    order = _get_client().order.fetch(order_id)
    notes = order.get("notes") or {}
    plan = notes.get("plan")
    if notes.get("user_id") != str(user.id) or plan not in PLAN_AMOUNTS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This payment does not belong to your account.",
        )

    db_user = db.query(User).filter(User.id == user.id).first()
    if db_user:
        db_user.plan = plan
        db_user.plan_expires_at = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(days=30)
        db_user.warning_email_sent = False
        db_user.expiry_email_sent = False
        db.commit()
    return plan
