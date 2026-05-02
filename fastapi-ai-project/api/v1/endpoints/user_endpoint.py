from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from database import SessionLocal
from schemas.user_schema import ChangePasswordRequest, OtpRequest, RefreshTokenRequest, ResendOtpRequest, TokenResponse, UserLogin, UserSignup
from services.auth_services import (
    authenticate_user,
    blacklist_token,
    create_token_pair,
    create_user,
    decode_jwt,
    get_user_by_email,
    get_user_by_id,
    get_user_by_username_or_email,
    hash_password,
    is_token_blacklisted,
    send_verification_otp,
    verify_otp,
    verify_password,
)

router = APIRouter()
bearer_scheme = HTTPBearer()


# DB dependency
def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def signup_user(user: UserSignup, db: Session):
    if user.password1 != user.password2:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Passwords do not match",
        )

    existing_user = get_user_by_username_or_email(db, user.username, user.email)
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Username or email already exists",
        )

    new_user = create_user(
        db=db,
        username=user.username,
        email=user.email,
        password=user.password,
        firstname=user.firstname,
        lastname=user.lastname,
    )

    return {
        "message": "User created",
        "id": new_user.id,
        "username": new_user.username,
        "email": new_user.email,
    }


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    token = credentials.credentials
    token_payload = decode_jwt(token, expected_type="access")
    if not token_payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid access token",
        )

    if is_token_blacklisted(db, token):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked",
        )

    try:
        user_id = int(token_payload["sub"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid access token",
        )

    user = get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    return user


@router.post("/signup", status_code=status.HTTP_201_CREATED)
def signup_user_api(user: UserSignup, db: Session = Depends(get_db)):
    result = signup_user(user, db)
    new_user = get_user_by_email(db, user.email)
    try:
        send_verification_otp(db, new_user)
    except Exception:
        pass
    return {**result, "email": user.email}


@router.post("/verify-otp", status_code=status.HTTP_200_OK)
def verify_otp_api(body: OtpRequest, db: Session = Depends(get_db)):
    success = verify_otp(db, body.email, body.otp)
    if not success:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired OTP.",
        )
    return {"message": "Email verified successfully."}


@router.post("/resend-otp", status_code=status.HTTP_200_OK)
def resend_otp_api(body: ResendOtpRequest, db: Session = Depends(get_db)):
    user = get_user_by_email(db, body.email)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No account found with this email.",
        )
    if user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already verified.",
        )
    try:
        send_verification_otp(db, user)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to send OTP. Please try again.",
        ) from e
    return {"message": "OTP resent successfully."}


@router.post("/login", response_model=TokenResponse)
def login_user_api(user: UserLogin, db: Session = Depends(get_db)):
    authenticated_user = authenticate_user(db, user.username, user.password)
    if not authenticated_user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not authenticated_user.is_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="not_verified",
            headers={"X-User-Email": authenticated_user.email},
        )

    return create_token_pair(authenticated_user)


@router.post("/refresh-token", response_model=TokenResponse)
def refresh_token_api(token_request: RefreshTokenRequest, db: Session = Depends(get_db)):
    token_payload = decode_jwt(token_request.refresh_token, expected_type="refresh")
    if not token_payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )

    try:
        user_id = int(token_payload["sub"])
    except (KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token",
        )

    user = get_user_by_id(db, user_id)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
        )

    return create_token_pair(user)


@router.post("/logout", status_code=status.HTTP_200_OK)
def logout_user_api(
    credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme),
    db: Session = Depends(get_db),
):
    token = credentials.credentials
    token_payload = decode_jwt(token, expected_type="access")
    if not token_payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid access token",
        )

    expires_at = datetime.fromtimestamp(token_payload["exp"], tz=timezone.utc)
    blacklist_token(db, token, expires_at)
    return {"message": "Logged out successfully"}


@router.get("/me")
def get_logged_in_user_api(current_user=Depends(get_current_user)):
    return {
        "id": current_user.id,
        "username": current_user.username,
        "email": current_user.email,
        "firstname": current_user.firstname,
        "lastname": current_user.lastname,
        "createdDate": current_user.createdDate,
        "isSuperAdmin": current_user.isSuperAdmin,
        "plan": current_user.plan,
        "plan_expires_at": current_user.plan_expires_at.isoformat() if current_user.plan_expires_at else None,
    }


@router.put("/change-password", status_code=status.HTTP_200_OK)
def change_password_api(
    body: ChangePasswordRequest,
    current_user=Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(body.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    if body.new_password != body.confirm_new_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New passwords do not match.",
        )

    if body.new_password == body.current_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="New password must be different from the current password.",
        )

    db_user = db.query(current_user.__class__).filter(current_user.__class__.id == current_user.id).first()
    db_user.password_hash = hash_password(body.new_password)
    db.commit()

    return {"message": "Password changed successfully."}
