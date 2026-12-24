from datetime import datetime, timedelta

from apscheduler.schedulers.background import BackgroundScheduler

from database import SessionLocal
from models.token_blacklist_model import TokenBlacklist
from models.user_model import User
from services.email_service import send_plan_expired_email, send_plan_warning_email


def check_plan_expiries():
    db = SessionLocal()
    try:
        now = datetime.utcnow()
        warning_threshold = now + timedelta(days=3)

        paid_users = (
            db.query(User)
            .filter(User.plan != "free", User.plan_expires_at != None)
            .all()
        )

        for user in paid_users:
            expires_at = user.plan_expires_at

            # Send 3-day warning (once)
            if (
                not user.warning_email_sent
                and expires_at <= warning_threshold
                and expires_at > now
            ):
                try:
                    send_plan_warning_email(
                        to_email=user.email,
                        firstname=user.firstname,
                        plan=user.plan,
                        expires_on=expires_at.strftime("%B %d, %Y"),
                    )
                    user.warning_email_sent = True
                    db.commit()
                except Exception as e:
                    print(f"Warning email failed for {user.email}: {e}")

            # Downgrade on expiry (once)
            if not user.expiry_email_sent and expires_at <= now:
                old_plan = user.plan
                try:
                    send_plan_expired_email(
                        to_email=user.email,
                        firstname=user.firstname,
                        plan=old_plan,
                    )
                except Exception as e:
                    print(f"Expiry email failed for {user.email}: {e}")

                user.plan = "free"
                user.plan_expires_at = None
                user.warning_email_sent = False
                user.expiry_email_sent = True
                db.commit()

    finally:
        db.close()


def purge_expired_tokens():
    """Blacklisted tokens past their expiry are already invalid, so the rows are dead weight."""
    db = SessionLocal()
    try:
        db.query(TokenBlacklist).filter(TokenBlacklist.expires_at < datetime.utcnow()).delete()
        db.commit()
    finally:
        db.close()


def start_scheduler():
    scheduler = BackgroundScheduler()
    scheduler.add_job(
        check_plan_expiries,
        trigger="cron",
        hour=0,
        minute=0,
        id="plan_expiry_check",
        replace_existing=True,
    )
    scheduler.add_job(
        purge_expired_tokens,
        trigger="cron",
        hour=3,
        minute=0,
        id="purge_expired_tokens",
        replace_existing=True,
    )
    scheduler.start()
    return scheduler
