from fastapi import APIRouter, Depends
from sqlalchemy import func, text
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import (
    Assessment,
    Career,
    CareerSkill,
    College,
    PlatformContent,
    QuizQuestion,
    Skill,
    StudentProfile,
)

router = APIRouter(tags=["Public"])


@router.get("/health")
def health_check(db: Session = Depends(get_db)):
    """Verify API and PostgreSQL database connectivity."""
    db.execute(text("SELECT 1"))
    return {"status": "healthy", "database": "connected"}


@router.get("/public/stats")
def get_public_stats(db: Session = Depends(get_db)):
    """Return real database counts and featured careers for the public landing page."""
    career_count = db.query(func.count(Career.id)).scalar() or 0
    college_count = db.query(func.count(College.id)).scalar() or 0
    skill_count = db.query(func.count(Skill.id)).scalar() or 0
    assessment_count = db.query(func.count(Assessment.id)).scalar() or 0
    quiz_count = db.query(func.count(QuizQuestion.id)).scalar() or 0
    student_profiles_count = db.query(func.count(StudentProfile.id)).scalar() or 0

    featured_careers_rows = (
        db.query(Career)
        .filter(Career.is_featured.is_(True))
        .order_by(Career.title)
        .limit(8)
        .all()
    )

    featured_careers = []
    for c in featured_careers_rows:
        c_skills = (
            db.query(Skill.name)
            .join(CareerSkill, CareerSkill.skill_id == Skill.id)
            .filter(CareerSkill.career_id == c.id)
            .order_by(CareerSkill.importance_weight.desc())
            .limit(6)
            .all()
        )
        featured_careers.append(
            {
                "id": str(c.id),
                "title": c.title,
                "slug": c.slug,
                "category": c.category,
                "overview": c.overview,
                "required_qualifications": c.required_qualifications,
                "skills": [row[0] for row in c_skills],
            }
        )

    faqs_row = db.query(PlatformContent).filter(PlatformContent.key == "faqs").first()
    faqs = faqs_row.content.get("items", []) if faqs_row and isinstance(faqs_row.content, dict) else []

    return {
        "statistics": {
            "career_paths": career_count,
            "listed_colleges": college_count,
            "skills_and_assessments": skill_count + assessment_count + quiz_count,
            "skills_count": skill_count,
            "assessments_count": assessment_count,
            "quiz_questions_count": quiz_count,
            "student_profiles": student_profiles_count,
        },
        "featured_careers": featured_careers,
        "faqs": faqs,
    }
