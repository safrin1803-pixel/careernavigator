from typing import List, Optional
import uuid

from pydantic import BaseModel, Field


class EducationItemInput(BaseModel):
    degree: str = Field(..., min_length=1, max_length=150)
    department: Optional[str] = Field(default=None, max_length=150)
    institution: str = Field(..., min_length=1, max_length=255)
    graduation_year: Optional[int] = Field(default=None, ge=1990, le=2036)
    cgpa_or_percentage: Optional[str] = Field(default=None, max_length=50)
    relevant_coursework: Optional[str] = None


class StudentSkillInput(BaseModel):
    skill_id: uuid.UUID
    proficiency_level: int = Field(default=3, ge=1, le=5)
    status: str = Field(default="in_progress")


class StudentProfileUpdateRequest(BaseModel):
    full_name: Optional[str] = Field(default=None, min_length=2, max_length=150)
    phone: Optional[str] = Field(default=None, max_length=30)
    location: Optional[str] = Field(default=None, max_length=150)
    college_name: Optional[str] = Field(default=None, max_length=255)
    degree: Optional[str] = Field(default=None, max_length=120)
    department: Optional[str] = Field(default=None, max_length=150)
    graduation_year: Optional[int] = Field(default=None, ge=1990, le=2036)
    headline: Optional[str] = Field(default=None, max_length=255)
    bio: Optional[str] = None
    linkedin_url: Optional[str] = Field(default=None, max_length=500)
    github_url: Optional[str] = Field(default=None, max_length=500)
    portfolio_url: Optional[str] = Field(default=None, max_length=500)
    target_career_id: Optional[uuid.UUID] = None
    interests: Optional[List[str]] = None
    languages: Optional[List[str]] = None
    educations: Optional[List[EducationItemInput]] = None
    skills: Optional[List[StudentSkillInput]] = None


class SavedItemRequest(BaseModel):
    item_type: str = Field(..., pattern="^(career|college|job)$")
    item_id: uuid.UUID
    notes: Optional[str] = None
