from datetime import datetime, timezone
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_db
from app.models import (
    ActivityLog,
    Career,
    CareerSkill,
    LearningRoadmap,
    RoadmapTask,
    Skill,
    StudentRoadmapProgress,
    StudentSkill,
    User,
)

router = APIRouter(prefix="/roadmaps", tags=["Learning Roadmaps"])


class RoadmapCreateRequest(BaseModel):
    career_id: uuid.UUID
    title: Optional[str] = None


class TaskCompleteRequest(BaseModel):
    is_completed: bool = True
    notes: Optional[str] = None


def _serialize_roadmap(db: Session, roadmap: LearningRoadmap, user_id: uuid.UUID) -> dict:
    career = db.query(Career).filter(Career.id == roadmap.career_id).first()
    progress_rows = (
        db.query(StudentRoadmapProgress)
        .filter(
            StudentRoadmapProgress.user_id == user_id,
            StudentRoadmapProgress.roadmap_id == roadmap.id,
        )
        .all()
    )
    progress_by_task = {p.task_id: p for p in progress_rows}

    tasks_out = []
    completed_skills = set()
    all_roadmap_skills = set()
    completed_count = 0

    for t in roadmap.tasks:
        prog = progress_by_task.get(t.id)
        done = bool(prog and prog.is_completed)
        if done:
            completed_count += 1
            for s in t.skills_to_learn or []:
                completed_skills.add(s)
        for s in t.skills_to_learn or []:
            all_roadmap_skills.add(s)

        tasks_out.append(
            {
                "id": str(t.id),
                "level": t.level,
                "title": t.title,
                "description": t.description,
                "skills_to_learn": t.skills_to_learn or [],
                "topics": t.topics or [],
                "learning_resources": t.learning_resources or [],
                "suggested_projects": t.suggested_projects or [],
                "certifications": t.certifications or [],
                "practice_activities": t.practice_activities or [],
                "estimated_hours": t.estimated_hours,
                "order_index": t.order_index,
                "is_completed": done,
                "completed_at": prog.completed_at.isoformat() if prog and prog.completed_at else None,
            }
        )

    total = len(tasks_out)
    progress_pct = round((completed_count / total) * 100.0, 1) if total > 0 else 0.0

    # Skill-gap personalized suggestions
    student_skill_names = {
        sk.name
        for _, sk in db.query(StudentSkill, Skill)
        .join(Skill, Skill.id == StudentSkill.skill_id)
        .filter(StudentSkill.user_id == user_id)
        .all()
    }
    career_skill_names = [
        sk.name
        for _, sk in db.query(CareerSkill, Skill)
        .join(Skill, Skill.id == CareerSkill.skill_id)
        .filter(CareerSkill.career_id == roadmap.career_id)
        .all()
    ]
    missing_skills = [s for s in career_skill_names if s not in student_skill_names]
    pending_skills = sorted(all_roadmap_skills - completed_skills)

    return {
        "id": str(roadmap.id),
        "career_id": str(roadmap.career_id),
        "career_title": career.title if career else "",
        "title": roadmap.title,
        "description": roadmap.description,
        "estimated_total_weeks": roadmap.estimated_total_weeks,
        "is_template": roadmap.is_template,
        "progress_pct": progress_pct,
        "completed_tasks": completed_count,
        "total_tasks": total,
        "completed_skills": sorted(completed_skills),
        "pending_skills": pending_skills,
        "skill_gap_suggestions": missing_skills,
        "certification_notice": "Completing learning tasks tracks study progress only; external certifications must be earned separately through issuing bodies.",
        "tasks": tasks_out,
    }


@router.get("")
def list_roadmaps(
    career_id: Optional[uuid.UUID] = Query(default=None),
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Return personalized or template learning roadmaps with current student progress."""
    query = db.query(LearningRoadmap).filter(
        (LearningRoadmap.user_id == current_user.id) | (LearningRoadmap.is_template.is_(True))
    )
    if career_id:
        query = query.filter(LearningRoadmap.career_id == career_id)

    roadmaps = query.order_by(LearningRoadmap.is_template.asc(), LearningRoadmap.title.asc()).all()
    return {"items": [_serialize_roadmap(db, rm, current_user.id) for rm in roadmaps]}


@router.post("", status_code=status.HTTP_201_CREATED)
def create_personalized_roadmap(
    payload: RoadmapCreateRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Create or return a personalized roadmap for the student's selected career."""
    existing = (
        db.query(LearningRoadmap)
        .filter(
            LearningRoadmap.user_id == current_user.id,
            LearningRoadmap.career_id == payload.career_id,
        )
        .first()
    )
    if existing:
        return _serialize_roadmap(db, existing, current_user.id)

    template = (
        db.query(LearningRoadmap)
        .filter(
            LearningRoadmap.career_id == payload.career_id,
            LearningRoadmap.is_template.is_(True),
        )
        .first()
    )
    if not template:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Template roadmap not found for this career.",
        )

    personal = LearningRoadmap(
        career_id=payload.career_id,
        user_id=current_user.id,
        title=payload.title or f"My {template.title}",
        description=template.description,
        estimated_total_weeks=template.estimated_total_weeks,
        is_template=False,
    )
    db.add(personal)
    db.flush()

    for t in template.tasks:
        db.add(
            RoadmapTask(
                roadmap_id=personal.id,
                level=t.level,
                title=t.title,
                description=t.description,
                skills_to_learn=t.skills_to_learn,
                topics=t.topics,
                learning_resources=t.learning_resources,
                suggested_projects=t.suggested_projects,
                certifications=t.certifications,
                practice_activities=t.practice_activities,
                estimated_hours=t.estimated_hours,
                order_index=t.order_index,
            )
        )

    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="roadmap_created",
            entity_type="learning_roadmap",
            entity_id=str(personal.id),
            details=f"Started personalized roadmap: {personal.title}",
        )
    )
    db.commit()
    db.refresh(personal)
    return _serialize_roadmap(db, personal, current_user.id)


@router.patch("/tasks/{task_id}/complete")
def toggle_roadmap_task(
    task_id: uuid.UUID,
    payload: TaskCompleteRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Mark a roadmap task completed or incomplete for the authenticated student."""
    task = db.query(RoadmapTask).filter(RoadmapTask.id == task_id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Roadmap task not found.")

    progress = (
        db.query(StudentRoadmapProgress)
        .filter(
            StudentRoadmapProgress.user_id == current_user.id,
            StudentRoadmapProgress.task_id == task.id,
        )
        .first()
    )
    now = datetime.now(timezone.utc)
    if not progress:
        progress = StudentRoadmapProgress(
            user_id=current_user.id,
            roadmap_id=task.roadmap_id,
            task_id=task.id,
            is_completed=payload.is_completed,
            completed_at=now if payload.is_completed else None,
            notes=payload.notes,
        )
        db.add(progress)
    else:
        progress.is_completed = payload.is_completed
        progress.completed_at = now if payload.is_completed else None
        if payload.notes is not None:
            progress.notes = payload.notes

    if payload.is_completed:
        db.add(
            ActivityLog(
                user_id=current_user.id,
                action="roadmap_task_completed",
                entity_type="roadmap_task",
                entity_id=str(task.id),
                details=f"Completed milestone: {task.title}",
            )
        )
    db.commit()

    roadmap = db.query(LearningRoadmap).filter(LearningRoadmap.id == task.roadmap_id).first()
    return _serialize_roadmap(db, roadmap, current_user.id)
