from typing import List
from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.models import Career, CareerRecommendation, Skill, StudentProfile, StudentSkill, User
from app.services.ai_service import generate_career_chat_reply
from app.services.readiness_service import compute_career_readiness

router = APIRouter(prefix="/assistant", tags=["AI Career Assistant"])


class ChatMessageItem(BaseModel):
    role: str
    content: str


class AssistantChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    history: List[ChatMessageItem] = Field(default_factory=list)


@router.post("/chat")
@limiter.limit("30/minute")
async def chat_with_assistant(
    request: Request,
    payload: AssistantChatRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """CareerNavigator AI Assistant grounded in the student's database profile."""
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    skills_rows = (
        db.query(Skill.name)
        .join(StudentSkill, StudentSkill.skill_id == Skill.id)
        .filter(StudentSkill.user_id == current_user.id)
        .all()
    )
    top_rec = (
        db.query(CareerRecommendation, Career)
        .join(Career, Career.id == CareerRecommendation.career_id)
        .filter(CareerRecommendation.user_id == current_user.id)
        .order_by(CareerRecommendation.rank_order.asc())
        .first()
    )
    readiness = compute_career_readiness(db, current_user.id)

    context_summary = {
        "full_name": current_user.full_name,
        "degree": profile.degree if profile else None,
        "department": profile.department if profile else None,
        "skills": [r[0] for r in skills_rows],
        "top_recommended_career": top_rec[1].title if top_rec else readiness.get("target_career"),
        "missing_skills": top_rec[0].missing_skills if top_rec else [],
        "readiness_score": readiness["overall_readiness_score"],
    }

    reply = await generate_career_chat_reply(
        message=payload.message,
        context_summary=context_summary,
        history=[h.model_dump() for h in payload.history],
    )
    return reply
