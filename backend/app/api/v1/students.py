import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_db
from app.models import (
    ActivityLog,
    AssessmentResult,
    Career,
    CareerRecommendation,
    College,
    EducationDetail,
    JobMatch,
    JobOpportunity,
    LearningRoadmap,
    Notification,
    Portfolio,
    Resume,
    RoadmapTask,
    SavedItem,
    Skill,
    StudentProfile,
    StudentRoadmapProgress,
    StudentSkill,
    User,
)
from app.schemas.student import SavedItemRequest, StudentProfileUpdateRequest
from app.services.readiness_service import compute_career_readiness
from app.services.recommendation_service import compute_and_save_recommendations

router = APIRouter(prefix="/students", tags=["Students"])


def _calculate_profile_completion(user: User, profile: StudentProfile, edu_count: int, skill_count: int) -> int:
    score = 15  # account basics
    checks = [
        bool(profile.phone),
        bool(profile.location),
        bool(profile.college_name),
        bool(profile.degree and profile.department),
        bool(profile.headline),
        bool(profile.bio),
        bool(profile.linkedin_url or profile.github_url),
        edu_count > 0,
        skill_count >= 3,
        bool(profile.interests),
    ]
    per_check = 85 / len(checks)
    score += int(round(sum(per_check for c in checks if c)))
    return min(score, 100)


@router.get("/profile")
def get_student_profile(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Get centralized student profile, educations, skills, saved items, and activity history."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id, profile_completion=20)
        db.add(profile)
        db.commit()
        db.refresh(profile)

    educations = (
        db.query(EducationDetail)
        .filter(EducationDetail.user_id == current_user.id)
        .order_by(EducationDetail.graduation_year.desc().nullslast())
        .all()
    )
    student_skills = (
        db.query(StudentSkill, Skill)
        .join(Skill, Skill.id == StudentSkill.skill_id)
        .filter(StudentSkill.user_id == current_user.id)
        .all()
    )
    all_skills = db.query(Skill).order_by(Skill.category, Skill.name).all()
    saved = db.query(SavedItem).filter(SavedItem.user_id == current_user.id).all()
    activities = (
        db.query(ActivityLog)
        .filter(ActivityLog.user_id == current_user.id)
        .order_by(ActivityLog.created_at.desc())
        .limit(15)
        .all()
    )

    return {
        "user": {
            "id": str(current_user.id),
            "full_name": current_user.full_name,
            "email": current_user.email,
            "role": current_user.role,
        },
        "profile": {
            "phone": profile.phone,
            "location": profile.location,
            "college_name": profile.college_name,
            "degree": profile.degree,
            "department": profile.department,
            "graduation_year": profile.graduation_year,
            "headline": profile.headline,
            "bio": profile.bio,
            "linkedin_url": profile.linkedin_url,
            "github_url": profile.github_url,
            "portfolio_url": profile.portfolio_url,
            "target_career_id": str(profile.target_career_id) if profile.target_career_id else None,
            "interests": profile.interests or [],
            "languages": profile.languages or [],
            "profile_completion": profile.profile_completion,
        },
        "educations": [
            {
                "id": str(e.id),
                "degree": e.degree,
                "department": e.department,
                "institution": e.institution,
                "graduation_year": e.graduation_year,
                "cgpa_or_percentage": e.cgpa_or_percentage,
                "relevant_coursework": e.relevant_coursework,
            }
            for e in educations
        ],
        "skills": [
            {
                "skill_id": str(sk.id),
                "name": sk.name,
                "category": sk.category,
                "skill_type": sk.skill_type,
                "proficiency_level": ss.proficiency_level,
                "status": ss.status,
            }
            for ss, sk in student_skills
        ],
        "available_skills": [
            {
                "id": str(sk.id),
                "name": sk.name,
                "category": sk.category,
                "skill_type": sk.skill_type,
            }
            for sk in all_skills
        ],
        "saved_items": [
            {"id": str(s.id), "item_type": s.item_type, "item_id": str(s.item_id)} for s in saved
        ],
        "activities": [
            {
                "id": str(a.id),
                "action": a.action,
                "details": a.details,
                "created_at": a.created_at.isoformat(),
            }
            for a in activities
        ],
    }


@router.put("/profile")
def update_student_profile(
    payload: StudentProfileUpdateRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Update centralized student profile, education details, and skills."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    if not profile:
        profile = StudentProfile(user_id=current_user.id)
        db.add(profile)
        db.flush()

    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()

    for field in [
        "phone",
        "location",
        "college_name",
        "degree",
        "department",
        "graduation_year",
        "headline",
        "bio",
        "linkedin_url",
        "github_url",
        "portfolio_url",
        "target_career_id",
        "interests",
        "languages",
    ]:
        val = getattr(payload, field)
        if val is not None:
            setattr(profile, field, val)

    if payload.educations is not None:
        db.query(EducationDetail).filter(EducationDetail.user_id == current_user.id).delete()
        for edu in payload.educations:
            db.add(EducationDetail(user_id=current_user.id, **edu.model_dump()))

    if payload.skills is not None:
        db.query(StudentSkill).filter(StudentSkill.user_id == current_user.id).delete()
        for sk in payload.skills:
            db.add(
                StudentSkill(
                    user_id=current_user.id,
                    skill_id=sk.skill_id,
                    proficiency_level=sk.proficiency_level,
                    status=sk.status,
                )
            )

    db.flush()
    edu_count = db.query(EducationDetail).filter(EducationDetail.user_id == current_user.id).count()
    skill_count = db.query(StudentSkill).filter(StudentSkill.user_id == current_user.id).count()
    profile.profile_completion = _calculate_profile_completion(current_user, profile, edu_count, skill_count)

    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="profile_updated",
            entity_type="student_profile",
            entity_id=str(profile.id),
            details=f"Updated student profile ({profile.profile_completion}% complete).",
        )
    )
    db.commit()

    # Refresh recommendations when profile or skills update
    compute_and_save_recommendations(db, current_user.id)
    return get_student_profile(current_user=current_user, db=db)


@router.post("/saved-items")
def save_item(
    payload: SavedItemRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Bookmark a career, college, or job opportunity."""
    existing = (
        db.query(SavedItem)
        .filter(
            SavedItem.user_id == current_user.id,
            SavedItem.item_type == payload.item_type,
            SavedItem.item_id == payload.item_id,
        )
        .first()
    )
    if existing:
        return {"id": str(existing.id), "saved": True}

    item = SavedItem(
        user_id=current_user.id,
        item_type=payload.item_type,
        item_id=payload.item_id,
        notes=payload.notes,
    )
    db.add(item)
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action=f"saved_{payload.item_type}",
            entity_type=payload.item_type,
            entity_id=str(payload.item_id),
            details=f"Bookmarked {payload.item_type}.",
        )
    )
    db.commit()
    return {"id": str(item.id), "saved": True}


@router.delete("/saved-items/{item_type}/{item_id}")
def unsave_item(
    item_type: str,
    item_id: uuid.UUID,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    deleted = (
        db.query(SavedItem)
        .filter(
            SavedItem.user_id == current_user.id,
            SavedItem.item_type == item_type,
            SavedItem.item_id == item_id,
        )
        .delete()
    )
    db.commit()
    if not deleted:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Saved item not found.")
    return {"saved": False}


@router.patch("/notifications/{notification_id}/read")
def mark_notification_read(
    notification_id: uuid.UUID,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    notif = (
        db.query(Notification)
        .filter(Notification.id == notification_id, Notification.user_id == current_user.id)
        .first()
    )
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    notif.is_read = True
    db.commit()
    return {"is_read": True}


@router.get("/readiness")
def get_readiness_analysis(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Return transparent weighted Career Readiness analysis."""
    return compute_career_readiness(db, current_user.id)


@router.get("/dashboard")
def get_student_dashboard(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Aggregate real database metrics, charts, and widgets for the Student Dashboard."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    latest_assessment = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == current_user.id)
        .order_by(AssessmentResult.created_at.desc())
        .first()
    )
    recs = (
        db.query(CareerRecommendation, Career)
        .join(Career, Career.id == CareerRecommendation.career_id)
        .filter(CareerRecommendation.user_id == current_user.id)
        .order_by(CareerRecommendation.rank_order.asc())
        .limit(5)
        .all()
    )
    if not recs:
        compute_and_save_recommendations(db, current_user.id)
        recs = (
            db.query(CareerRecommendation, Career)
            .join(Career, Career.id == CareerRecommendation.career_id)
            .filter(CareerRecommendation.user_id == current_user.id)
            .order_by(CareerRecommendation.rank_order.asc())
            .limit(5)
            .all()
        )

    student_skills = (
        db.query(StudentSkill, Skill)
        .join(Skill, Skill.id == StudentSkill.skill_id)
        .filter(StudentSkill.user_id == current_user.id)
        .all()
    )
    skills_completed = sum(1 for ss, _ in student_skills if ss.status == "completed" or ss.proficiency_level >= 4)

    resumes = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.updated_at.desc())
        .all()
    )
    best_resume_completion = max((r.completion_score for r in resumes), default=0)

    saved_colleges_cnt = (
        db.query(SavedItem)
        .filter(SavedItem.user_id == current_user.id, SavedItem.item_type == "college")
        .count()
    )
    saved_jobs = (
        db.query(SavedItem, JobOpportunity)
        .join(JobOpportunity, JobOpportunity.id == SavedItem.item_id)
        .filter(SavedItem.user_id == current_user.id, SavedItem.item_type == "job")
        .limit(5)
        .all()
    )
    saved_colleges = (
        db.query(SavedItem, College)
        .join(College, College.id == SavedItem.item_id)
        .filter(SavedItem.user_id == current_user.id, SavedItem.item_type == "college")
        .limit(5)
        .all()
    )

    job_matches_cnt = db.query(JobMatch).filter(JobMatch.user_id == current_user.id).count()

    # Roadmap summary
    target_career_id = profile.target_career_id if profile and profile.target_career_id else (recs[0][1].id if recs else None)
    roadmap_widget = None
    learning_progress_chart = []
    if target_career_id:
        roadmap = (
            db.query(LearningRoadmap)
            .filter(LearningRoadmap.career_id == target_career_id)
            .order_by(LearningRoadmap.is_template.asc())
            .first()
        )
        if roadmap:
            tasks = (
                db.query(RoadmapTask)
                .filter(RoadmapTask.roadmap_id == roadmap.id)
                .order_by(RoadmapTask.order_index.asc())
                .all()
            )
            done_ids = {
                p.task_id
                for p in db.query(StudentRoadmapProgress)
                .filter(
                    StudentRoadmapProgress.user_id == current_user.id,
                    StudentRoadmapProgress.roadmap_id == roadmap.id,
                    StudentRoadmapProgress.is_completed.is_(True),
                )
                .all()
            }
            pct = round((len(done_ids) / len(tasks)) * 100, 1) if tasks else 0
            roadmap_widget = {
                "roadmap_id": str(roadmap.id),
                "title": roadmap.title,
                "completed_tasks": len(done_ids),
                "total_tasks": len(tasks),
                "progress_pct": pct,
                "next_task": next((t.title for t in tasks if t.id not in done_ids), "All milestones completed!"),
            }
            for lvl in ["Beginner", "Intermediate", "Advanced", "Job Ready"]:
                lvl_tasks = [t for t in tasks if t.level == lvl]
                lvl_done = sum(1 for t in lvl_tasks if t.id in done_ids)
                learning_progress_chart.append(
                    {
                        "level": lvl,
                        "completed": lvl_done,
                        "total": len(lvl_tasks),
                        "pct": round((lvl_done / len(lvl_tasks)) * 100, 1) if lvl_tasks else 0,
                    }
                )

    readiness = compute_career_readiness(db, current_user.id)

    notifications = (
        db.query(Notification)
        .filter(Notification.user_id == current_user.id)
        .order_by(Notification.created_at.desc())
        .limit(6)
        .all()
    )
    activities = (
        db.query(ActivityLog)
        .filter(ActivityLog.user_id == current_user.id)
        .order_by(ActivityLog.created_at.desc())
        .limit(8)
        .all()
    )
    portfolio = db.query(Portfolio).filter(Portfolio.user_id == current_user.id).first()

    # Recharts datasets
    skill_progress_chart = [
        {
            "name": sk.name[:16],
            "proficiency": ss.proficiency_level * 20,
            "level": ss.proficiency_level,
        }
        for ss, sk in student_skills[:8]
    ]
    assessment_chart = (
        [{"category": k, "score": v} for k, v in latest_assessment.category_scores.items()]
        if latest_assessment and latest_assessment.category_scores
        else []
    )
    interest_distribution_chart = (
        [{"domain": k, "score": v} for k, v in latest_assessment.domain_scores.items()]
        if latest_assessment and latest_assessment.domain_scores
        else [
            {"domain": r[1].category, "score": r[0].suitability_score}
            for r in recs[:5]
        ]
    )

    return {
        "welcome": {
            "full_name": current_user.full_name,
            "headline": profile.headline if profile else None,
            "profile_completion": profile.profile_completion if profile else 20,
            "target_career": readiness["target_career"],
        },
        "overview_cards": {
            "assessment_status": "Completed" if latest_assessment else "Not Started",
            "assessment_score": latest_assessment.overall_score if latest_assessment else None,
            "career_recommendations_count": len(recs),
            "skills_completed": skills_completed,
            "total_skills_tracked": len(student_skills),
            "resume_completion": best_resume_completion,
            "saved_colleges": saved_colleges_cnt,
            "job_matches": job_matches_cnt,
        },
        "charts": {
            "skill_progress": skill_progress_chart,
            "assessment_performance": assessment_chart,
            "career_interest_distribution": interest_distribution_chart,
            "learning_progress": learning_progress_chart,
        },
        "widgets": {
            "recommended_careers": [
                {
                    "career_id": str(c.id),
                    "title": c.title,
                    "category": c.category,
                    "suitability_score": rec.suitability_score,
                    "missing_skills": rec.missing_skills,
                }
                for rec, c in recs
            ],
            "readiness": readiness,
            "learning_roadmap": roadmap_widget,
            "recent_activities": [
                {
                    "id": str(a.id),
                    "action": a.action,
                    "details": a.details,
                    "created_at": a.created_at.isoformat(),
                }
                for a in activities
            ],
            "saved_opportunities": [
                {
                    "id": str(j.id),
                    "title": j.title,
                    "organization": j.organization,
                    "type": j.opportunity_type,
                }
                for _, j in saved_jobs
            ],
            "saved_colleges_list": [
                {"id": str(col.id), "name": col.name, "city": col.city, "state": col.state}
                for _, col in saved_colleges
            ],
            "resume_status": {
                "count": len(resumes),
                "latest_title": resumes[0].title if resumes else None,
                "completion_score": best_resume_completion,
            },
            "portfolio_status": {
                "exists": portfolio is not None,
                "is_published": portfolio.is_published if portfolio else False,
                "slug": portfolio.slug if portfolio else None,
            },
            "notifications": [
                {
                    "id": str(n.id),
                    "title": n.title,
                    "message": n.message,
                    "type": n.notification_type,
                    "is_read": n.is_read,
                    "link": n.link,
                    "created_at": n.created_at.isoformat(),
                }
                for n in notifications
            ],
        },
    }
