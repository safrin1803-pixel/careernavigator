from typing import Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import JobOpportunity

router = APIRouter(prefix="/jobs", tags=["Jobs & Internships"])


def _serialize_job(j: JobOpportunity) -> dict:
    return {
        "id": str(j.id),
        "title": j.title,
        "organization": j.organization,
        "opportunity_type": j.opportunity_type,
        "domain": j.domain,
        "experience_level": j.experience_level,
        "location": j.location,
        "description": j.description,
        "required_skills": j.required_skills or [],
        "application_url": j.application_url,
        "is_verified": j.is_verified,
        "data_label": j.data_label,
        "created_at": j.created_at.isoformat(),
    }


@router.get("")
def list_jobs(
    q: Optional[str] = Query(default=None),
    opportunity_type: Optional[str] = Query(default=None),
    domain: Optional[str] = Query(default=None),
    skill: Optional[str] = Query(default=None),
    experience_level: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Explore curated job and internship listings with clear sample/verified labels."""
    query = db.query(JobOpportunity).filter(JobOpportunity.is_active.is_(True))
    if opportunity_type and opportunity_type != "All":
        query = query.filter(JobOpportunity.opportunity_type == opportunity_type)
    if domain and domain != "All":
        query = query.filter(JobOpportunity.domain == domain)
    if experience_level and experience_level != "All":
        query = query.filter(JobOpportunity.experience_level.ilike(f"%{experience_level.strip()}%"))
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(
            JobOpportunity.title.ilike(term)
            | JobOpportunity.organization.ilike(term)
            | JobOpportunity.description.ilike(term)
        )

    jobs = query.order_by(JobOpportunity.created_at.desc()).all()
    if skill:
        sk_low = skill.strip().lower()
        jobs = [j for j in jobs if any(sk_low in s.lower() for s in (j.required_skills or []))]

    all_active = db.query(JobOpportunity).filter(JobOpportunity.is_active.is_(True)).all()
    domains = sorted({j.domain for j in all_active})
    exp_levels = sorted({j.experience_level for j in all_active})

    return {
        "filters": {"domains": domains, "experience_levels": exp_levels},
        "items": [_serialize_job(j) for j in jobs],
    }


@router.get("/{job_id}")
def get_job_detail(job_id: uuid.UUID, db: Session = Depends(get_db)):
    job = db.query(JobOpportunity).filter(JobOpportunity.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Opportunity not found.")
    return _serialize_job(job)
