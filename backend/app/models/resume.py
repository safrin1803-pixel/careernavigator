import uuid
from typing import List, Optional

from sqlalchemy import Boolean, Float, ForeignKey, Integer, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import UUIDTimestampMixin


class Resume(Base, UUIDTimestampMixin):
    __tablename__ = "resumes"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    target_role: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    template_name: Mapped[str] = mapped_column(
        String(80), default="Modern Professional", nullable=False
    )
    summary_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    content: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    completion_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    is_primary: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    versions: Mapped[List["ResumeVersion"]] = relationship(
        back_populates="resume", cascade="all, delete-orphan"
    )
    sections: Mapped[List["ResumeSection"]] = relationship(
        back_populates="resume",
        order_by="ResumeSection.order_index",
        cascade="all, delete-orphan",
    )


class ResumeVersion(Base, UUIDTimestampMixin):
    __tablename__ = "resume_versions"

    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    version_number: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    label: Mapped[str] = mapped_column(String(150), nullable=False)
    snapshot_content: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    ai_generated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    resume: Mapped["Resume"] = relationship(back_populates="versions")


class ResumeSection(Base, UUIDTimestampMixin):
    __tablename__ = "resume_sections"

    resume_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="CASCADE"), index=True, nullable=False
    )
    section_key: Mapped[str] = mapped_column(String(80), nullable=False)
    section_title: Mapped[str] = mapped_column(String(150), nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    is_visible: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    items: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)

    resume: Mapped["Resume"] = relationship(back_populates="sections")


class ResumeAnalysis(Base, UUIDTimestampMixin):
    __tablename__ = "resume_analyses"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    resume_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True
    )
    file_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    stored_file_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    target_role: Mapped[Optional[str]] = mapped_column(String(150), nullable=True)
    job_description_text: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    extracted_text: Mapped[str] = mapped_column(Text, nullable=False)
    compatibility_score: Mapped[float] = mapped_column(Float, nullable=False)
    skills_match_pct: Mapped[float] = mapped_column(Float, nullable=False)
    matched_keywords: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    missing_keywords: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    missing_sections: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    formatting_concerns: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    recommendations: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    scoring_criteria: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)


class JobDescription(Base, UUIDTimestampMixin):
    __tablename__ = "job_descriptions"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    company: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)
    raw_text: Mapped[str] = mapped_column(Text, nullable=False)
    extracted_skills: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    extracted_qualifications: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    experience_requirement: Mapped[Optional[str]] = mapped_column(String(200), nullable=True)


class JobMatch(Base, UUIDTimestampMixin):
    __tablename__ = "job_matches"

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    job_description_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("job_descriptions.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    resume_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("resumes.id", ondelete="SET NULL"), nullable=True
    )
    overall_match_score: Mapped[float] = mapped_column(Float, nullable=False)
    matched_skills: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    partial_skills: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    missing_skills: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    education_compatibility: Mapped[str] = mapped_column(String(120), nullable=False)
    experience_compatibility: Mapped[str] = mapped_column(String(120), nullable=False)
    suggested_improvements: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    learning_suggestions: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)

    job_description: Mapped["JobDescription"] = relationship()
