import uuid
from typing import Optional

from sqlalchemy import Boolean, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import UUIDTimestampMixin


class Portfolio(Base, UUIDTimestampMixin):
    __tablename__ = "portfolios"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    template_name: Mapped[str] = mapped_column(
        String(80), default="Modern Developer", nullable=False
    )
    theme_color: Mapped[str] = mapped_column(String(20), default="#7027C8", nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    hero_title: Mapped[str] = mapped_column(String(200), nullable=False)
    hero_subtitle: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)
    about_me: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    # Controls which profile/portfolio sections are publicly displayed
    visibility_settings: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    content: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)


class JobOpportunity(Base, UUIDTimestampMixin):
    __tablename__ = "job_opportunities"

    title: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    organization: Mapped[str] = mapped_column(String(200), index=True, nullable=False)
    opportunity_type: Mapped[str] = mapped_column(
        String(40), index=True, nullable=False
    )  # Job, Internship
    domain: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    experience_level: Mapped[str] = mapped_column(String(80), index=True, nullable=False)
    location: Mapped[str] = mapped_column(String(150), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    required_skills: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    application_url: Mapped[str] = mapped_column(String(500), nullable=False)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    data_label: Mapped[str] = mapped_column(
        String(80), default="Demonstration Sample Listing", nullable=False
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class SavedItem(Base, UUIDTimestampMixin):
    __tablename__ = "saved_items"
    __table_args__ = (
        UniqueConstraint("user_id", "item_type", "item_id", name="uq_user_saved_item"),
    )

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    item_type: Mapped[str] = mapped_column(
        String(40), index=True, nullable=False
    )  # career, college, job
    item_id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), index=True, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class QuizQuestion(Base, UUIDTimestampMixin):
    __tablename__ = "quiz_questions"

    category: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(30), index=True, nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    options: Mapped[list] = mapped_column(JSONB, nullable=False)
    correct_option_index: Mapped[int] = mapped_column(Integer, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    topic_tag: Mapped[str] = mapped_column(String(100), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)


class QuizAttempt(Base, UUIDTimestampMixin):
    __tablename__ = "quiz_attempts"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    category: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    difficulty: Mapped[str] = mapped_column(String(30), default="all", nullable=False)
    total_questions: Mapped[int] = mapped_column(Integer, nullable=False)
    correct_answers: Mapped[int] = mapped_column(Integer, nullable=False)
    score_percentage: Mapped[float] = mapped_column(Float, nullable=False)
    duration_seconds: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    weak_topics: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    answer_details: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)


class Notification(Base, UUIDTimestampMixin):
    __tablename__ = "notifications"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False)
    notification_type: Mapped[str] = mapped_column(String(40), default="info", nullable=False)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    link: Mapped[Optional[str]] = mapped_column(String(300), nullable=True)

    user: Mapped["User"] = relationship(back_populates="notifications")


class ActivityLog(Base, UUIDTimestampMixin):
    __tablename__ = "activity_logs"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    action: Mapped[str] = mapped_column(String(120), nullable=False)
    entity_type: Mapped[Optional[str]] = mapped_column(String(80), nullable=True)
    entity_id: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    details: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    user: Mapped["User"] = relationship(back_populates="activity_logs")


class PlatformContent(Base, UUIDTimestampMixin):
    __tablename__ = "platform_contents"

    key: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    content: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    is_published: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
