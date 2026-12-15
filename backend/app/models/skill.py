import uuid
from typing import Optional

from sqlalchemy import ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import UUIDTimestampMixin


class Skill(Base, UUIDTimestampMixin):
    __tablename__ = "skills"

    name: Mapped[str] = mapped_column(String(120), unique=True, index=True, nullable=False)
    category: Mapped[str] = mapped_column(String(100), index=True, nullable=False)
    skill_type: Mapped[str] = mapped_column(String(50), default="technical", nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)


class StudentSkill(Base, UUIDTimestampMixin):
    __tablename__ = "student_skills"
    __table_args__ = (UniqueConstraint("user_id", "skill_id", name="uq_user_skill"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    skill_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("skills.id", ondelete="CASCADE"), index=True, nullable=False
    )
    proficiency_level: Mapped[int] = mapped_column(Integer, default=3, nullable=False)  # 1-5
    status: Mapped[str] = mapped_column(String(30), default="in_progress", nullable=False)

    user: Mapped["User"] = relationship(back_populates="student_skills")
    skill: Mapped["Skill"] = relationship()
