from app.core.database import Base
from app.models.user import User, StudentProfile, EducationDetail, PasswordResetToken
from app.models.skill import Skill, StudentSkill
from app.models.assessment import (
    Assessment,
    AssessmentQuestion,
    AssessmentOption,
    AssessmentResponse,
    AssessmentResult,
)
from app.models.career import Career, CareerSkill, CareerRecommendation
from app.models.college import College, Department, CollegeFee
from app.models.roadmap import LearningRoadmap, RoadmapTask, StudentRoadmapProgress
from app.models.resume import (
    Resume,
    ResumeVersion,
    ResumeSection,
    ResumeAnalysis,
    JobDescription,
    JobMatch,
)
from app.models.employability import (
    Portfolio,
    JobOpportunity,
    SavedItem,
    QuizQuestion,
    QuizAttempt,
    Notification,
    ActivityLog,
    PlatformContent,
)

__all__ = [
    "Base",
    "User",
    "StudentProfile",
    "EducationDetail",
    "PasswordResetToken",
    "Skill",
    "StudentSkill",
    "Assessment",
    "AssessmentQuestion",
    "AssessmentOption",
    "AssessmentResponse",
    "AssessmentResult",
    "Career",
    "CareerSkill",
    "CareerRecommendation",
    "College",
    "Department",
    "CollegeFee",
    "LearningRoadmap",
    "RoadmapTask",
    "StudentRoadmapProgress",
    "Resume",
    "ResumeVersion",
    "ResumeSection",
    "ResumeAnalysis",
    "JobDescription",
    "JobMatch",
    "Portfolio",
    "JobOpportunity",
    "SavedItem",
    "QuizQuestion",
    "QuizAttempt",
    "Notification",
    "ActivityLog",
    "PlatformContent",
]
