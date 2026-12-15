import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_db
from app.models import (
    ActivityLog,
    Assessment,
    AssessmentOption,
    AssessmentQuestion,
    AssessmentResponse,
    AssessmentResult,
    Notification,
    User,
)
from app.schemas.assessment import AssessmentSubmitRequest
from app.services.recommendation_service import compute_and_save_recommendations

router = APIRouter(prefix="/assessments", tags=["Assessments"])


@router.get("")
def list_assessments(db: Session = Depends(get_db)):
    """List active career assessments."""
    rows = db.query(Assessment).filter(Assessment.is_active.is_(True)).all()
    return [
        {
            "id": str(a.id),
            "title": a.title,
            "slug": a.slug,
            "description": a.description,
            "disclaimer": a.disclaimer,
            "question_count": len(a.questions),
        }
        for a in rows
    ]


@router.get("/history")
def get_assessment_history(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Return assessment submission history for the authenticated student."""
    results = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == current_user.id)
        .order_by(AssessmentResult.created_at.desc())
        .all()
    )
    return [
        {
            "id": str(r.id),
            "assessment_id": str(r.assessment_id),
            "overall_score": r.overall_score,
            "category_scores": r.category_scores,
            "domain_scores": r.domain_scores,
            "summary": r.summary,
            "created_at": r.created_at.isoformat(),
        }
        for r in results
    ]


@router.get("/{assessment_id}")
def get_assessment_detail(assessment_id: uuid.UUID, db: Session = Depends(get_db)):
    """Retrieve assessment metadata with ordered questions and options."""
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")

    return {
        "id": str(assessment.id),
        "title": assessment.title,
        "slug": assessment.slug,
        "description": assessment.description,
        "disclaimer": assessment.disclaimer,
        "questions": [
            {
                "id": str(q.id),
                "category": q.category,
                "question_text": q.question_text,
                "question_type": q.question_type,
                "order_index": q.order_index,
                "weight": q.weight,
                "is_required": q.is_required,
                "options": [
                    {
                        "id": str(o.id),
                        "option_text": o.option_text,
                        "option_value": o.option_value,
                        "order_index": o.order_index,
                    }
                    for o in q.options
                ],
            }
            for q in assessment.questions
        ],
    }


@router.post("/{assessment_id}/submit")
def submit_assessment(
    assessment_id: uuid.UUID,
    payload: AssessmentSubmitRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Score submitted assessment answers, persist responses/results, and generate recommendations."""
    assessment = db.query(Assessment).filter(Assessment.id == assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")

    questions_by_id = {q.id: q for q in assessment.questions}
    answers_by_qid = {r.question_id: r for r in payload.responses}

    # Validate required questions
    for q in assessment.questions:
        if not q.is_required:
            continue
        ans = answers_by_qid.get(q.id)
        if not ans:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"Response missing for required question: {q.category}",
            )
        if q.question_type == "rating":
            if ans.rating_value is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=f"Rating value (1-5) required for question: {q.category}",
                )
        elif not ans.selected_option_ids:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail=f"At least one option must be selected for: {q.category}",
            )

    category_scores: dict[str, float] = {}
    domain_scores: dict[str, float] = {}

    result = AssessmentResult(
        user_id=current_user.id,
        assessment_id=assessment.id,
        category_scores={},
        domain_scores={},
        overall_score=0.0,
        status="completed",
    )
    db.add(result)
    db.flush()

    total_weighted = 0.0
    max_possible = 0.0

    for ans in payload.responses:
        q = questions_by_id.get(ans.question_id)
        if not q:
            continue

        options_by_id = {o.id: o for o in q.options}
        cat_score = 0.0

        if q.question_type == "rating" and ans.rating_value is not None:
            cat_score = round((ans.rating_value / 5.0) * 100.0, 1)
            multiplier = (ans.rating_value / 5.0) * q.weight
            for opt in q.options:
                for domain, w in (opt.trait_weights or {}).items():
                    domain_scores[domain] = round(domain_scores.get(domain, 0.0) + w * multiplier, 2)
        else:
            valid_opts = [options_by_id[oid] for oid in ans.selected_option_ids if oid in options_by_id]
            if valid_opts:
                cat_score = 100.0
            for opt in valid_opts:
                for domain, w in (opt.trait_weights or {}).items():
                    domain_scores[domain] = round(domain_scores.get(domain, 0.0) + w * q.weight, 2)

        category_scores[q.category] = cat_score
        total_weighted += cat_score * q.weight
        max_possible += 100.0 * q.weight

        db.add(
            AssessmentResponse(
                result_id=result.id,
                question_id=q.id,
                selected_option_ids=[str(oid) for oid in ans.selected_option_ids],
                rating_value=ans.rating_value,
                text_response=ans.text_response,
            )
        )

    result.category_scores = category_scores
    result.domain_scores = domain_scores
    result.overall_score = round((total_weighted / max_possible) * 100.0, 1) if max_possible > 0 else 0.0

    top_domain = max(domain_scores, key=domain_scores.get) if domain_scores else "Software Development"
    result.summary = (
        f"Strongest alignment observed in {top_domain}. "
        "Recommendations below reflect guidance from your submitted answers and current skills."
    )

    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="assessment_completed",
            entity_type="assessment_result",
            entity_id=str(result.id),
            details=f"Completed {assessment.title} (top alignment: {top_domain}).",
        )
    )
    db.add(
        Notification(
            user_id=current_user.id,
            title="Assessment Results Ready",
            message=f"Your Smart Career Assessment is scored. Top alignment: {top_domain}.",
            notification_type="success",
            link="/careers",
        )
    )
    db.commit()
    db.refresh(result)

    recommendations = compute_and_save_recommendations(db, current_user.id, result)

    return {
        "result": {
            "id": str(result.id),
            "overall_score": result.overall_score,
            "category_scores": result.category_scores,
            "domain_scores": result.domain_scores,
            "summary": result.summary,
            "disclaimer": assessment.disclaimer,
            "created_at": result.created_at.isoformat(),
        },
        "recommendations": recommendations,
    }
