import os

import stripe
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from models.user_model import User

stripe.api_key = os.getenv("STRIPE_SECRET_KEY")

PLAN_PRICE_IDS = {
    "premium": os.getenv("STRIPE_PREMIUM_PRICE_ID"),
    "elite": os.getenv("STRIPE_ELITE_PRICE_ID"),
}

FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:5173")


def get_or_create_stripe_customer(db: Session, user: User) -> str:
    if user.stripe_customer_id:
        return user.stripe_customer_id

    customer = stripe.Customer.create(
        email=user.email,
        name=f"{user.firstname} {user.lastname}",
        metadata={"user_id": str(user.id)},
    )
    user.stripe_customer_id = customer.id
    db.commit()
    return customer.id


def create_checkout_session(db: Session, user: User, plan: str) -> str:
    if plan not in PLAN_PRICE_IDS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid plan '{plan}'. Choose 'premium' or 'elite'.",
        )

    price_id = PLAN_PRICE_IDS[plan]
    if not price_id:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Stripe price ID for '{plan}' plan is not configured.",
        )

    customer_id = get_or_create_stripe_customer(db, user)

    session = stripe.checkout.Session.create(
        customer=customer_id,
        payment_method_types=["card"],
        line_items=[{"price": price_id, "quantity": 1}],
        mode="subscription",
        success_url=f"{FRONTEND_URL}/payment/success?plan={plan}",
        cancel_url=f"{FRONTEND_URL}/payment/cancel",
        metadata={"user_id": str(user.id), "plan": plan},
    )
    return session.url


def handle_webhook_event(payload: bytes, sig_header: str, db: Session):
    webhook_secret = os.getenv("STRIPE_WEBHOOK_SECRET")
    if not webhook_secret:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Stripe webhook secret is not configured.",
        )

    try:
        event = stripe.Webhook.construct_event(payload, sig_header, webhook_secret)
    except stripe.errors.SignatureVerificationError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Stripe webhook signature.",
        )

    if event["type"] == "checkout.session.completed":
        session = event["data"]["object"]
        _upgrade_user_plan(db, session)

    elif event["type"] == "customer.subscription.deleted":
        subscription = event["data"]["object"]
        _downgrade_user_plan(db, subscription)


def _upgrade_user_plan(db: Session, session: dict):
    user_id = session.get("metadata", {}).get("user_id")
    plan = session.get("metadata", {}).get("plan")

    if not user_id or not plan:
        return

    user = db.query(User).filter(User.id == int(user_id)).first()
    if user:
        user.plan = plan
        db.commit()


def _downgrade_user_plan(db: Session, subscription: dict):
    customer_id = subscription.get("customer")
    if not customer_id:
        return

    user = db.query(User).filter(User.stripe_customer_id == customer_id).first()
    if user:
        user.plan = "free"
        db.commit()
