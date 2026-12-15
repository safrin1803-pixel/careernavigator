import uuid
from typing import List, Optional

from sqlalchemy import Boolean, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import UUIDTimestampMixin


class Assessment(Base, UUIDTimestampMixin):
    __tablename__ = "assessments"

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    slug: Mapped[str] = mapped_column(String(120), unique=True, nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    disclaimer: Mapped[str] = mapped_column(
        Text,
        default="Recommendations provide structured guidance based on your submitted responses, not guaranteed career predictions.",
        nullable=False,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    questions: Mapped[List["AssessmentQuestion"]] = relationship(
        back_populates="assessment",
        order_by="AssessmentQuestion.order_index",
        cascade="all, delete-orphan",
    )


class AssessmentQuestion(Base, UUIDTimestampMixin):
    __tablename__ = "assessment_questions"

    assessment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("assessments.id", ondelete="CASCADE"), index=True, nullable=False
    )
    category: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    question_text: Mapped[str] = mapped_column(Text, nullable=False)
    question_type: Mapped[str] = mapped_column(
        String(40), nullable=False
    )  # single_choice, multiple_choice, multiple_selection, rating
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    weight: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    is_required: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    assessment: Mapped["Assessment"] = relationship(back_populates="questions")
    options: Mapped[List["AssessmentOption"]] = relationship(
        back_populates="question",
        order_by="AssessmentOption.order_index",
        cascade="all, delete-orphan",
    )


class AssessmentOption(Base, UUIDTimestampMixin):
    __tablename__ = "assessment_options"

    question_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("assessment_questions.id", ondelete="CASCADE"), index=True, nullable=False
    )
    option_text: Mapped[str] = mapped_column(String(300), nullable=False)
    option_value: Mapped[str] = mapped_column(String(120), nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    # Weights mapping domain/career categories e.g. {"Software Development": 3, "Data Science": 2}
    trait_weights: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)

    question: Mapped["AssessmentQuestion"] = relationship(back_populates="options")


class AssessmentResult(Base, UUIDTimestampMixin):
    __tablename__ = "assessment_results"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    assessment_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("assessments.id", ondelete="CASCADE"), index=True, nullable=False
    )
    category_scores: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    domain_scores: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    overall_score: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    status: Mapped[str] = mapped_column(String(30), default="completed", nullable=False)
    summary: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    responses: Mapped[List["AssessmentResponse"]] = relationship(
        back_populates="result", cascade="all, delete-orphan"
    )


class AssessmentResponse(Base, UUIDTimestampMixin):
    __tablename__ = "assessment_responses"

    result_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("assessment_results.id", ondelete="CASCADE"), index=True, nullable=False
    )
    question_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("assessment_questions.id", ondelete="CASCADE"), nullable=False
    )
    selected_option_ids: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    rating_value: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    text_response: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    result: Mapped["AssessmentResult"] = relationship(back_populates="responses")
