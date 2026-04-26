import uuid
from datetime import datetime, timezone

from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from database import Base


def _now():
    return datetime.now(timezone.utc)


class ChatrazeConversation(Base):
    __tablename__ = "chatraze_conversations"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(Text, nullable=False, default="New Chat")
    is_compacted = Column(Boolean, nullable=False, default=False)
    created_at = Column(String, nullable=False, default=lambda: _now().isoformat())
    updated_at = Column(String, nullable=False, default=lambda: _now().isoformat())

    messages = relationship(
        "ChatrazeMessage",
        back_populates="conversation",
        cascade="all, delete-orphan",
        order_by="ChatrazeMessage.created_at",
    )
    documents = relationship(
        "ChatrazeDocument",
        back_populates="conversation",
        cascade="all, delete-orphan",
    )


class ChatrazeMessage(Base):
    __tablename__ = "chatraze_messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    conversation_id = Column(
        UUID(as_uuid=True),
        ForeignKey("chatraze_conversations.id", ondelete="CASCADE"),
        nullable=False,
    )
    role = Column(String(16), nullable=False)
    content = Column(Text, nullable=False)
    is_summary = Column(Boolean, nullable=False, default=False)
    token_count = Column(Integer, nullable=False, default=0)
    created_at = Column(String, nullable=False, default=lambda: _now().isoformat())

    conversation = relationship("ChatrazeConversation", back_populates="messages")


class ChatrazeDocument(Base):
    __tablename__ = "chatraze_documents"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    conversation_id = Column(
        UUID(as_uuid=True),
        ForeignKey("chatraze_conversations.id", ondelete="CASCADE"),
        nullable=False,
    )
    filename = Column(Text, nullable=False)
    chroma_namespace = Column(Text, nullable=False)
    created_at = Column(String, nullable=False, default=lambda: _now().isoformat())

    conversation = relationship("ChatrazeConversation", back_populates="documents")
