from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_db
from app.models import ActivityLog, QuizAttempt, QuizQuestion, User

router = APIRouter(prefix="/practice", tags=["Skill Practice"])

PRACTICE_CATEGORIES = [
    "Python",
    "Java",
    "C",
    "SQL",
    "Data Structures",
    "Web Development",
    "Database Management",
    "Artificial Intelligence",
    "Cybersecurity",
    "Aptitude",
]


class QuizAnswerItem(BaseModel):
    question_id: uuid.UUID
    selected_option_index: int = Field(..., ge=0, le=10)


class QuizSubmitRequest(BaseModel):
    category: str
    difficulty: str = "all"
    duration_seconds: int = Field(default=0, ge=0)
    answers: List[QuizAnswerItem] = Field(..., min_length=1)


@router.get("/categories")
def list_practice_categories(db: Session = Depends(get_db)):
    rows = db.query(QuizQuestion).filter(QuizQuestion.is_active.is_(True)).all()
    counts: dict[str, int] = {}
    for r in rows:
        counts[r.category] = counts.get(r.category, 0) + 1
    return {
        "categories": [
            {"name": cat, "question_count": counts.get(cat, 0)}
            for cat in PRACTICE_CATEGORIES
        ]
    }


@router.get("/questions")
def get_quiz_questions(
    category: str = Query(...),
    difficulty: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    query = db.query(QuizQuestion).filter(
        QuizQuestion.is_active.is_(True),
        QuizQuestion.category == category,
    )
    if difficulty and difficulty != "all":
        query = query.filter(QuizQuestion.difficulty == difficulty)
    questions = query.all()
    return {
        "items": [
            {
                "id": str(q.id),
                "category": q.category,
                "difficulty": q.difficulty,
                "question_text": q.question_text,
                "options": q.options,
                "topic_tag": q.topic_tag,
            }
            for q in questions
        ]
    }


@router.post("/submit")
def submit_quiz_attempt(
    payload: QuizSubmitRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    q_ids = [a.question_id for a in payload.answers]
    questions = db.query(QuizQuestion).filter(QuizQuestion.id.in_(q_ids)).all()
    q_map = {q.id: q for q in questions}
    if not q_map:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No valid quiz questions found.")

    correct_count = 0
    weak_topics_set = set()
    details = []

    for ans in payload.answers:
        q = q_map.get(ans.question_id)
        if not q:
            continue
        is_correct = ans.selected_option_index == q.correct_option_index
        if is_correct:
            correct_count += 1
        else:
            weak_topics_set.add(q.topic_tag)

        details.append(
            {
                "question_id": str(q.id),
                "question_text": q.question_text,
                "selected_option_index": ans.selected_option_index,
                "correct_option_index": q.correct_option_index,
                "is_correct": is_correct,
                "explanation": q.explanation,
                "topic_tag": q.topic_tag,
            }
        )

    total = len(details)
    score_pct = round((correct_count / total) * 100.0, 1) if total > 0 else 0.0
    weak_topics = sorted(weak_topics_set)

    attempt = QuizAttempt(
        user_id=current_user.id,
        category=payload.category,
        difficulty=payload.difficulty,
        total_questions=total,
        correct_answers=correct_count,
        score_percentage=score_pct,
        duration_seconds=payload.duration_seconds,
        weak_topics=weak_topics,
        answer_details=details,
    )
    db.add(attempt)
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="practice_quiz_completed",
            entity_type="quiz_attempt",
            entity_id=str(attempt.id),
            details=f"Scored {score_pct}% in {payload.category} practice quiz.",
        )
    )
    db.commit()
    db.refresh(attempt)

    return {
        "id": str(attempt.id),
        "category": attempt.category,
        "total_questions": total,
        "correct_answers": correct_count,
        "score_percentage": score_pct,
        "duration_seconds": attempt.duration_seconds,
        "weak_topics": weak_topics,
        "answer_details": details,
        "created_at": attempt.created_at.isoformat(),
    }


@router.get("/history")
def get_quiz_history(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(QuizAttempt)
        .filter(QuizAttempt.user_id == current_user.id)
        .order_by(QuizAttempt.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": str(r.id),
                "category": r.category,
                "difficulty": r.difficulty,
                "total_questions": r.total_questions,
                "correct_answers": r.correct_answers,
                "score_percentage": r.score_percentage,
                "duration_seconds": r.duration_seconds,
                "weak_topics": r.weak_topics,
                "created_at": r.created_at.isoformat(),
            }
            for r in rows
        ]
    }
