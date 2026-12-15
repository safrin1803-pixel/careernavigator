from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import College, CollegeFee, Department

router = APIRouter(prefix="/colleges", tags=["Colleges"])


class CollegeCompareRequest(BaseModel):
    college_ids: List[uuid.UUID] = Field(..., min_length=2, max_length=3)


def _serialize_college(college: College) -> dict:
    return {
        "id": str(college.id),
        "name": college.name,
        "slug": college.slug,
        "city": college.city,
        "state": college.state,
        "country": college.country,
        "website": college.website,
        "overview": college.overview,
        "eligibility_criteria": college.eligibility_criteria,
        "admission_info": college.admission_info,
        "placement_info": college.placement_info,
        "is_verified": college.is_verified,
        "data_label": college.data_label,
        "departments": [
            {
                "id": str(d.id),
                "name": d.name,
                "degree_type": d.degree_type,
                "duration_years": d.duration_years,
                "courses_offered": d.courses_offered or [],
                "eligibility": d.eligibility,
                "intake_capacity": d.intake_capacity,
            }
            for d in college.departments
        ],
        "fees": [
            {
                "id": str(f.id),
                "department_id": str(f.department_id) if f.department_id else None,
                "program_name": f.program_name,
                "tuition_fee_annual": float(f.tuition_fee_annual),
                "hostel_fee_annual": float(f.hostel_fee_annual) if f.hostel_fee_annual is not None else None,
                "other_fees_annual": float(f.other_fees_annual) if f.other_fees_annual is not None else None,
                "currency": f.currency,
                "academic_year": f.academic_year,
                "notes": f.notes,
            }
            for f in college.fees
        ],
    }


@router.get("")
def list_colleges(
    q: Optional[str] = Query(default=None),
    state: Optional[str] = Query(default=None),
    city: Optional[str] = Query(default=None),
    department: Optional[str] = Query(default=None),
    course: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
):
    """Search and filter colleges by state, city, department, and course."""
    query = db.query(College)
    if state and state != "All":
        query = query.filter(College.state.ilike(f"%{state.strip()}%"))
    if city and city != "All":
        query = query.filter(College.city.ilike(f"%{city.strip()}%"))
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(College.name.ilike(term) | College.overview.ilike(term))
    if department:
        query = (
            query.join(Department, Department.college_id == College.id)
            .filter(Department.name.ilike(f"%{department.strip()}%"))
            .distinct()
        )

    colleges = query.order_by(College.name.asc()).all()
    if course:
        c_lower = course.strip().lower()
        colleges = [
            col
            for col in colleges
            if any(
                c_lower in str(crs).lower() or c_lower in d.degree_type.lower()
                for d in col.departments
                for crs in (d.courses_offered or [])
            )
        ]

    all_colleges = db.query(College).all()
    states = sorted({c.state for c in all_colleges})
    cities = sorted({c.city for c in all_colleges})

    return {
        "filters": {"states": states, "cities": cities},
        "items": [_serialize_college(c) for c in colleges],
    }


@router.post("/compare")
def compare_colleges(payload: CollegeCompareRequest, db: Session = Depends(get_db)):
    """Compare up to 3 colleges side by side."""
    colleges = db.query(College).filter(College.id.in_(payload.college_ids)).all()
    if len(colleges) < 2:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Select at least two valid colleges to compare.",
        )
    return {"colleges": [_serialize_college(c) for c in colleges]}


@router.get("/{college_id}")
def get_college_detail(college_id: uuid.UUID, db: Session = Depends(get_db)):
    college = db.query(College).filter(College.id == college_id).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found.")
    return _serialize_college(college)
