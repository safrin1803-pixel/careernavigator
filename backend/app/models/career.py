import uuid
from typing import List, Optional

from sqlalchemy import Boolean, Float, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import UUIDTimestampMixin


class Career(Base, UUIDTimestampMixin):
    __tablename__ = "careers"

    title: Mapped[str] = mapped_column(String(150), unique=True, index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(150), unique=True, index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    overview: Mapped[str] = mapped_column(Text, nullable=False)
    responsibilities: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    required_qualifications: Mapped[str] = mapped_column(Text, nullable=False)
    soft_skills: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    recommended_certifications: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    learning_resources: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    related_roles: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    # Used transparently by recommendation scoring engine
    trait_profile: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    is_featured: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    career_skills: Mapped[List["CareerSkill"]] = relationship(
        back_populates="career", cascade="all, delete-orphan"
    )
    roadmaps: Mapped[List["LearningRoadmap"]] = relationship(
        back_populates="career", cascade="all, delete-orphan"
    )


class CareerSkill(Base, UUIDTimestampMixin):
    __tablename__ = "career_skills"
    __table_args__ = (UniqueConstraint("career_id", "skill_id", name="uq_career_skill"),)

    career_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("careers.id", ondelete="CASCADE"), index=True, nullable=False
    )
    skill_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("skills.id", ondelete="CASCADE"), index=True, nullable=False
    )
    importance_weight: Mapped[float] = mapped_column(Float, default=1.0, nullable=False)
    is_core: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    career: Mapped["Career"] = relationship(back_populates="career_skills")
    skill: Mapped["Skill"] = relationship()


class CareerRecommendation(Base, UUIDTimestampMixin):
    __tablename__ = "career_recommendations"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    career_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("careers.id", ondelete="CASCADE"), index=True, nullable=False
    )
    assessment_result_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("assessment_results.id", ondelete="SET NULL"), nullable=True
    )
    suitability_score: Mapped[float] = mapped_column(Float, nullable=False)
    matching_strengths: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    missing_skills: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    score_breakdown: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    rank_order: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    career: Mapped["Career"] = relationship()
