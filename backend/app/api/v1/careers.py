from typing import Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_db
from app.models import (
    Career,
    CareerRecommendation,
    CareerSkill,
    LearningRoadmap,
    RoadmapTask,
    SavedItem,
    Skill,
    StudentSkill,
    User,
)
from app.schemas.assessment import CareerCompareRequest
from app.services.recommendation_service import compute_and_save_recommendations

router = APIRouter(prefix="/careers", tags=["Careers"])


def _serialize_career(db: Session, career: Career, user_id: Optional[uuid.UUID] = None) -> dict:
    skills_rows = (
        db.query(CareerSkill, Skill)
        .join(Skill, Skill.id == CareerSkill.skill_id)
        .filter(CareerSkill.career_id == career.id)
        .order_by(CareerSkill.importance_weight.desc())
        .all()
    )
    roadmap = (
        db.query(LearningRoadmap)
        .filter(LearningRoadmap.career_id == career.id, LearningRoadmap.is_template.is_(True))
        .first()
    )
    suitability_score = None
    is_bookmarked = False
    if user_id:
        rec = (
            db.query(CareerRecommendation)
            .filter(
                CareerRecommendation.user_id == user_id,
                CareerRecommendation.career_id == career.id,
            )
            .first()
        )
        if rec:
            suitability_score = rec.suitability_score
        is_bookmarked = (
            db.query(SavedItem)
            .filter(
                SavedItem.user_id == user_id,
                SavedItem.item_type == "career",
                SavedItem.item_id == career.id,
            )
            .first()
            is not None
        )

    return {
        "id": str(career.id),
        "title": career.title,
        "slug": career.slug,
        "category": career.category,
        "overview": career.overview,
        "responsibilities": career.responsibilities,
        "required_qualifications": career.required_qualifications,
        "technical_skills": [
            {
                "id": str(sk.id),
                "name": sk.name,
                "category": sk.category,
                "importance_weight": cs.importance_weight,
                "is_core": cs.is_core,
            }
            for cs, sk in skills_rows
        ],
        "soft_skills": career.soft_skills,
        "recommended_certifications": career.recommended_certifications,
        "learning_resources": career.learning_resources,
        "related_roles": career.related_roles,
        "is_featured": career.is_featured,
        "roadmap_id": str(roadmap.id) if roadmap else None,
        "suitability_score": suitability_score,
        "is_bookmarked": is_bookmarked,
    }


@router.get("")
def list_careers(
    q: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Search and filter careers by keyword, category, and required skill."""
    query = db.query(Career)
    if category and category != "All":
        query = query.filter(Career.category == category)
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(Career.title.ilike(term) | Career.overview.ilike(term))
    if skill:
        query = (
            query.join(CareerSkill, CareerSkill.career_id == Career.id)
            .join(Skill, Skill.id == CareerSkill.skill_id)
            .filter(Skill.name.ilike(f"%{skill.strip()}%"))
            .distinct()
        )
    careers = query.order_by(Career.is_featured.desc(), Career.title.asc()).all()
    categories = [r[0] for r in db.query(Career.category).distinct().order_by(Career.category).all()]
    return {
        "categories": categories,
        "items": [_serialize_career(db, c) for c in careers],
    }


@router.post("/recommendations")
def generate_recommendations(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Recalculate personalized career recommendations from assessment and profile data."""
    recs = compute_and_save_recommendations(db, current_user.id)
    return {
        "disclaimer": "Recommendations are guidance based on your submitted responses and skills, not guaranteed predictions.",
        "recommendations": recs,
    }


@router.get("/recommendations/me")
def get_my_recommendations(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Fetch stored career recommendations for the student, computing initial ones if empty."""
    recs = (
        db.query(CareerRecommendation, Career)
        .join(Career, Career.id == CareerRecommendation.career_id)
        .filter(CareerRecommendation.user_id == current_user.id)
        .order_by(CareerRecommendation.rank_order.asc())
        .all()
    )
    if not recs:
        computed = compute_and_save_recommendations(db, current_user.id)
        return {
            "disclaimer": "Recommendations are guidance based on your submitted responses and skills, not guaranteed predictions.",
            "recommendations": computed,
        }
    return {
        "disclaimer": "Recommendations are guidance based on your submitted responses and skills, not guaranteed predictions.",
        "recommendations": [
            {
                "id": str(rec.id),
                "career_id": str(c.id),
                "career_title": c.title,
                "category": c.category,
                "suitability_score": rec.suitability_score,
                "matching_strengths": rec.matching_strengths,
                "missing_skills": rec.missing_skills,
                "required_education": c.required_qualifications,
                "recommended_learning_path": f"/roadmaps?careerId={c.id}",
                "score_breakdown": rec.score_breakdown,
                "rank_order": rec.rank_order,
            }
            for rec, c in recs
        ],
    }


@router.post("/compare")
def compare_careers(
    payload: CareerCompareRequest,
    db: Session = Depends(get_db),
):
    """Compare 2 to 3 careers side by side."""
    careers = db.query(Career).filter(Career.id.in_(payload.career_ids)).all()
    if len(careers) < 2:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="At least two valid careers are required for comparison.",
        )
    return {"careers": [_serialize_career(db, c) for c in careers]}


@router.post("/simulate")
def simulate_what_if_careers(
    payload: CareerCompareRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """What-If Career Simulator comparing student's skill gap and roadmap delta across 2-3 careers."""
    careers = db.query(Career).filter(Career.id.in_(payload.career_ids)).all()
    if len(careers) < 2:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Select 2 or 3 valid careers to simulate.",
        )

    student_skills = {
        sk.name
        for _, sk in db.query(StudentSkill, Skill)
        .join(Skill, Skill.id == StudentSkill.skill_id)
        .filter(StudentSkill.user_id == current_user.id)
        .all()
    }

    simulations = []
    for c in careers:
        c_skills = [
            sk.name
            for _, sk in db.query(CareerSkill, Skill)
            .join(Skill, Skill.id == CareerSkill.skill_id)
            .filter(CareerSkill.career_id == c.id)
            .all()
        ]
        matched = [s for s in c_skills if s in student_skills]
        missing = [s for s in c_skills if s not in student_skills]
        readiness_est = round((len(matched) / len(c_skills)) * 100.0, 1) if c_skills else 0.0

        roadmap = (
            db.query(LearningRoadmap)
            .filter(LearningRoadmap.career_id == c.id, LearningRoadmap.is_template.is_(True))
            .first()
        )
        tasks = (
            db.query(RoadmapTask)
            .filter(RoadmapTask.roadmap_id == roadmap.id)
            .order_by(RoadmapTask.order_index.asc())
            .all()
            if roadmap
            else []
        )
        total_hours = sum(t.estimated_hours for t in tasks)
        simulations.append(
            {
                "career_id": str(c.id),
                "title": c.title,
                "category": c.category,
                "required_qualifications": c.required_qualifications,
                "matched_skills": matched,
                "missing_skills": missing,
                "skill_coverage_pct": readiness_est,
                "estimated_roadmap_hours": total_hours,
                "roadmap_milestones": [
                    {"level": t.level, "title": t.title, "hours": t.estimated_hours}
                    for t in tasks
                ],
            }
        )

    return {
        "assumption_notice": "Simulated comparison estimates learning effort using template roadmap hours and current profile skills. Career transitions vary by individual pace and market conditions.",
        "simulations": simulations,
    }


@router.get("/{career_id}")
def get_career_detail(
    career_id: uuid.UUID,
    db: Session = Depends(get_db),
):
    """Fetch full details for a single career."""
    career = db.query(Career).filter(Career.id == career_id).first()
    if not career:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Career not found.")
    return _serialize_career(db, career)
