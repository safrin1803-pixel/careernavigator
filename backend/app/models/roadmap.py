import uuid
from datetime import datetime
from typing import List, Optional

from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import UUIDTimestampMixin


class LearningRoadmap(Base, UUIDTimestampMixin):
    __tablename__ = "learning_roadmaps"

    career_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("careers.id", ondelete="CASCADE"), index=True, nullable=False
    )
    user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    estimated_total_weeks: Mapped[int] = mapped_column(Integer, default=16, nullable=False)
    is_template: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    career: Mapped["Career"] = relationship(back_populates="roadmaps")
    tasks: Mapped[List["RoadmapTask"]] = relationship(
        back_populates="roadmap",
        order_by="RoadmapTask.order_index",
        cascade="all, delete-orphan",
    )


class RoadmapTask(Base, UUIDTimestampMixin):
    __tablename__ = "roadmap_tasks"

    roadmap_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("learning_roadmaps.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    level: Mapped[str] = mapped_column(
        String(40), index=True, nullable=False
    )  # Beginner, Intermediate, Advanced, Job Ready
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    skills_to_learn: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    topics: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    learning_resources: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    suggested_projects: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    certifications: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    practice_activities: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    estimated_hours: Mapped[int] = mapped_column(Integer, default=8, nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=1, nullable=False)

    roadmap: Mapped["LearningRoadmap"] = relationship(back_populates="tasks")


class StudentRoadmapProgress(Base, UUIDTimestampMixin):
    __tablename__ = "student_roadmap_progress"
    __table_args__ = (UniqueConstraint("user_id", "task_id", name="uq_user_roadmap_task"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    roadmap_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("learning_roadmaps.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    task_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("roadmap_tasks.id", ondelete="CASCADE"), index=True, nullable=False
    )
    is_completed: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
