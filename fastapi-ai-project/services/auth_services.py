import base64
import hashlib
import hmac
import json
import os
import secrets
import string
from datetime import date, datetime, timedelta, timezone

from dotenv import load_dotenv
from sqlalchemy.orm import Session
from models.user_model import User
from models.token_blacklist_model import TokenBlacklist
from passlib.context import CryptContext

load_dotenv()

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
JWT_SECRET_KEY = os.getenv("JWT_SECRET_KEY", "change-this-secret-key")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "30"))
REFRESH_TOKEN_EXPIRE_DAYS = int(os.getenv("REFRESH_TOKEN_EXPIRE_DAYS", "7"))


def _base64url_encode(data: bytes):
    """Encode bytes using JWT-safe base64 without trailing padding."""
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode("utf-8")


def _base64url_decode(data: str):
    """Decode JWT-safe base64 text after restoring the required padding."""
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def _json_dumps(data: dict):
    """Convert a dictionary into compact JSON bytes for JWT signing."""
    return json.dumps(data, separators=(",", ":"), sort_keys=True).encode("utf-8")


def _create_jwt(payload: dict, expires_delta: timedelta, token_type: str):
    """Create and sign a JWT with an expiry time and token type."""
    expire = datetime.now(timezone.utc) + expires_delta
    token_payload = {
        **payload,
        "type": token_type,
        "exp": int(expire.timestamp()),
        "iat": int(datetime.now(timezone.utc).timestamp()),
    }

    header = {"alg": "HS256", "typ": "JWT"}
    header_segment = _base64url_encode(_json_dumps(header))
    payload_segment = _base64url_encode(_json_dumps(token_payload))
    signing_input = f"{header_segment}.{payload_segment}".encode("utf-8")
    signature = hmac.new(
        JWT_SECRET_KEY.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()

    return f"{header_segment}.{payload_segment}.{_base64url_encode(signature)}"


def decode_jwt(token: str, expected_type: str):
    """Verify a JWT signature, expiry, and type, then return its payload."""
    try:
        header_segment, payload_segment, signature_segment = token.split(".")
    except ValueError:
        return None

    signing_input = f"{header_segment}.{payload_segment}".encode("utf-8")
    expected_signature = hmac.new(
        JWT_SECRET_KEY.encode("utf-8"),
        signing_input,
        hashlib.sha256,
    ).digest()

    try:
        actual_signature = _base64url_decode(signature_segment)
        payload = json.loads(_base64url_decode(payload_segment))
    except (ValueError, json.JSONDecodeError):
        return None

    if not hmac.compare_digest(actual_signature, expected_signature):
        return None

    if payload.get("type") != expected_type:
        return None

    if payload.get("exp", 0) < int(datetime.now(timezone.utc).timestamp()):
        return None

    return payload


def create_access_token(user: User):
    """Create a short-lived access token for API authorization."""
    return _create_jwt(
        payload={"sub": str(user.id), "email": user.email},
        expires_delta=timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES),
        token_type="access",
    )


def create_refresh_token(user: User):
    """Create a longer-lived refresh token used to request new tokens."""
    return _create_jwt(
        payload={"sub": str(user.id), "email": user.email},
        expires_delta=timedelta(days=REFRESH_TOKEN_EXPIRE_DAYS),
        token_type="refresh",
    )


def create_token_pair(user: User):
    """Create both access and refresh tokens for a logged-in user."""
    return {
        "access_token": create_access_token(user),
        "refresh_token": create_refresh_token(user),
        "token_type": "bearer",
    }


def hash_password(password: str):
    """Hash a plain text password before saving it in the database."""
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str):
    """Check whether a plain text password matches a saved password hash."""
    return pwd_context.verify(plain, hashed)


def get_user_by_email(db: Session, email: str):
    """Fetch one user by email, or return None if no user exists."""
    return db.query(User).filter(User.email == email).first()


def get_user_by_id(db: Session, user_id: int):
    """Fetch one user by database id, or return None if no user exists."""
    return db.query(User).filter(User.id == user_id).first()


def get_user_by_username_or_email(db: Session, username: str, email: str):
    """Fetch a user matching either username or email for duplicate checks."""
    return (
        db.query(User)
        .filter((User.username == username) | (User.email == email))
        .first()
    )


def authenticate_user(db: Session, email: str, password: str):
    """Validate login credentials and return the user when they are correct."""
    user = (
        db.query(User)
        .filter((User.email == email) | (User.username == email))
        .first()
    )
    if not user:
        return None

    if not verify_password(password, user.password_hash):
        return None

    return user


def blacklist_token(db: Session, token: str, expires_at: datetime):
    entry = TokenBlacklist(token=token, expires_at=expires_at)
    db.add(entry)
    db.commit()


def is_token_blacklisted(db: Session, token: str) -> bool:
    return (
        db.query(TokenBlacklist)
        .filter(TokenBlacklist.token == token)
        .first()
        is not None
    )


def check_and_increment_usage(db: Session, user: User):
    """Reset daily count if it's a new day, then enforce plan query limits."""
    from models.user_model import PLAN_LIMITS

    # Re-fetch from this session so changes are tracked and persisted
    db_user = db.query(User).filter(User.id == user.id).first()
    if not db_user:
        return False

    if db_user.isSuperAdmin:
        return True

    today = date.today()
    if db_user.last_query_date != today:
        db_user.daily_query_count = 0
        db_user.last_query_date = today

    limit = PLAN_LIMITS.get(db_user.plan, 0)
    if db_user.daily_query_count >= limit:
        return False

    db_user.daily_query_count += 1
    db.commit()
    return True


OTP_EXPIRE_MINUTES = 10


def generate_otp() -> str:
    return "".join(secrets.choice(string.digits) for _ in range(6))


def send_verification_otp(db: Session, user: User) -> None:
    from services.email_service import send_otp_email

    otp = generate_otp()
    db_user = db.query(User).filter(User.id == user.id).first()
    db_user.otp_code = otp
    db_user.otp_expires_at = datetime.now(timezone.utc) + timedelta(minutes=OTP_EXPIRE_MINUTES)
    db.commit()
    send_otp_email(db_user.email, db_user.firstname, otp)


def verify_otp(db: Session, email: str, otp: str) -> bool:
    user = db.query(User).filter(User.email == email).first()
    if not user:
        return False
    if not user.otp_code or user.otp_code != otp:
        return False
    if not user.otp_expires_at or datetime.now(timezone.utc).replace(tzinfo=None) > user.otp_expires_at:
        return False
    user.is_verified = True
    user.otp_code = None
    user.otp_expires_at = None
    db.commit()
    return True


def create_user(
    db: Session,
    username: str,
    email: str,
    password: str,
    firstname: str,
    lastname: str,
):
    """Create a user record with a hashed password and normal user privileges."""
    user_data = {
        "username": username,
        "email": email,
        "password_hash": hash_password(password),
        "firstname": firstname,
        "lastname": lastname,
        "isSuperAdmin": False,
    }

    new_user = User(
        **user_data
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return new_user
