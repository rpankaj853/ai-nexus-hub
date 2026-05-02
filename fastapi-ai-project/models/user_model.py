from datetime import datetime, date

from sqlalchemy import Boolean, Column, Date, DateTime, Integer, String
from database import Base

PLAN_LIMITS = {
    "free": 3,
    "premium": 50,
    "elite": 100,
}


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True)
    email = Column(String, unique=True, index=True)
    password_hash = Column(String)
    firstname = Column(String)
    lastname = Column(String)
    createdDate = Column(DateTime, default=datetime.utcnow)
    isSuperAdmin = Column(Boolean, default=False)
    plan = Column(String, default="free", nullable=False)
    daily_query_count = Column(Integer, default=0, nullable=False)
    last_query_date = Column(Date, nullable=True)

    is_verified = Column(Boolean, default=False, nullable=False)
    otp_code = Column(String(6), nullable=True)
    otp_expires_at = Column(DateTime, nullable=True)
    plan_expires_at = Column(DateTime, nullable=True)
    warning_email_sent = Column(Boolean, default=False, nullable=False)
    expiry_email_sent = Column(Boolean, default=False, nullable=False)
