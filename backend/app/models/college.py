import uuid
from typing import List, Optional

from sqlalchemy import Boolean, ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import UUIDTimestampMixin


class College(Base, UUIDTimestampMixin):
    __tablename__ = "colleges"

    name: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    slug: Mapped[str] = mapped_column(String(255), unique=True, index=True, nullable=False)
    city: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    state: Mapped[str] = mapped_column(String(120), index=True, nullable=False)
    country: Mapped[str] = mapped_column(String(100), default="India", nullable=False)
    website: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    overview: Mapped[str] = mapped_column(Text, nullable=False)
    eligibility_criteria: Mapped[str] = mapped_column(Text, nullable=False)
    admission_info: Mapped[str] = mapped_column(Text, nullable=False)
    placement_info: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    data_label: Mapped[str] = mapped_column(
        String(80), default="Demonstration Sample Data", nullable=False
    )

    departments: Mapped[List["Department"]] = relationship(
        back_populates="college", cascade="all, delete-orphan"
    )
    fees: Mapped[List["CollegeFee"]] = relationship(
        back_populates="college", cascade="all, delete-orphan"
    )


class Department(Base, UUIDTimestampMixin):
    __tablename__ = "departments"

    college_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("colleges.id", ondelete="CASCADE"), index=True, nullable=False
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    degree_type: Mapped[str] = mapped_column(String(100), nullable=False)
    duration_years: Mapped[int] = mapped_column(Integer, default=4, nullable=False)
    courses_offered: Mapped[list] = mapped_column(JSONB, default=list, nullable=False)
    eligibility: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    intake_capacity: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    college: Mapped["College"] = relationship(back_populates="departments")
    fees: Mapped[List["CollegeFee"]] = relationship(
        back_populates="department", cascade="all, delete-orphan"
    )


class CollegeFee(Base, UUIDTimestampMixin):
    __tablename__ = "college_fees"

    college_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("colleges.id", ondelete="CASCADE"), index=True, nullable=False
    )
    department_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("departments.id", ondelete="CASCADE"), index=True, nullable=True
    )
    program_name: Mapped[str] = mapped_column(String(200), nullable=False)
    tuition_fee_annual: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    hostel_fee_annual: Mapped[Optional[float]] = mapped_column(Numeric(12, 2), nullable=True)
    other_fees_annual: Mapped[Optional[float]] = mapped_column(Numeric(12, 2), nullable=True)
    currency: Mapped[str] = mapped_column(String(10), default="INR", nullable=False)
    academic_year: Mapped[str] = mapped_column(String(30), default="2025-2026", nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    college: Mapped["College"] = relationship(back_populates="fees")
    department: Mapped[Optional["Department"]] = relationship(back_populates="fees")
