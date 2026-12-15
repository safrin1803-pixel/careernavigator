import csv
from io import StringIO
import re
from typing import List, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from pydantic import BaseModel, Field
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.core.database import get_db
from app.models import (
    Assessment,
    AssessmentOption,
    AssessmentQuestion,
    AssessmentResult,
    Career,
    CareerRecommendation,
    College,
    CollegeFee,
    Department,
    JobOpportunity,
    PlatformContent,
    Portfolio,
    QuizQuestion,
    Resume,
    ResumeVersion,
    Skill,
    StudentProfile,
    User,
)

router = APIRouter(prefix="/admin", tags=["Admin"], dependencies=[Depends(get_current_admin)])


def _slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.strip().lower()).strip("-") or uuid.uuid4().hex[:8]


# --- Schemas ---
class StudentStatusRequest(BaseModel):
    is_active: bool


class AdminCollegeRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=255)
    city: str = Field(..., min_length=2, max_length=120)
    state: str = Field(..., min_length=2, max_length=120)
    country: str = "India"
    website: Optional[str] = None
    overview: str = Field(..., min_length=5)
    eligibility_criteria: str = Field(..., min_length=3)
    admission_info: str = Field(..., min_length=3)
    placement_info: Optional[str] = None
    is_verified: bool = False
    data_label: str = "Demonstration Sample Data"


class AdminDepartmentRequest(BaseModel):
    college_id: uuid.UUID
    name: str = Field(..., min_length=2, max_length=200)
    degree_type: str = Field(..., min_length=2, max_length=100)
    duration_years: int = Field(default=4, ge=1, le=8)
    courses_offered: List[str] = Field(default_factory=list)
    eligibility: Optional[str] = None
    intake_capacity: Optional[int] = None


class AdminFeeRequest(BaseModel):
    college_id: uuid.UUID
    department_id: Optional[uuid.UUID] = None
    program_name: str = Field(..., min_length=2, max_length=200)
    tuition_fee_annual: float = Field(..., ge=0)
    hostel_fee_annual: Optional[float] = Field(default=None, ge=0)
    other_fees_annual: Optional[float] = Field(default=None, ge=0)
    currency: str = "INR"
    academic_year: str = "2025-2026"
    notes: Optional[str] = None


class AdminCareerRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=150)
    category: str = Field(..., min_length=2, max_length=100)
    overview: str = Field(..., min_length=10)
    responsibilities: List[str] = Field(default_factory=list)
    required_qualifications: str = Field(..., min_length=3)
    soft_skills: List[str] = Field(default_factory=list)
    recommended_certifications: List[str] = Field(default_factory=list)
    related_roles: List[str] = Field(default_factory=list)
    is_featured: bool = False


class AdminSkillRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    category: str = Field(..., min_length=2, max_length=100)
    skill_type: str = "technical"
    description: Optional[str] = None


class AdminQuizQuestionRequest(BaseModel):
    category: str = Field(..., min_length=1, max_length=100)
    difficulty: str = Field(..., min_length=2, max_length=30)
    question_text: str = Field(..., min_length=5)
    options: List[str] = Field(..., min_length=2, max_length=6)
    correct_option_index: int = Field(..., ge=0, le=5)
    explanation: str = Field(..., min_length=3)
    topic_tag: str = Field(..., min_length=2, max_length=100)


class AdminAssessmentQuestionRequest(BaseModel):
    assessment_id: uuid.UUID
    category: str
    question_text: str
    question_type: str = "single_choice"
    order_index: int = 1
    weight: float = 1.0
    options: List[dict] = Field(default_factory=list)


class AdminJobRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    organization: str = Field(..., min_length=2, max_length=200)
    opportunity_type: str = Field(..., pattern="^(Job|Internship)$")
    domain: str
    experience_level: str
    location: str
    description: str
    required_skills: List[str] = Field(default_factory=list)
    application_url: str
    is_verified: bool = False
    data_label: str = "Demonstration Sample Listing"
    is_active: bool = True


class AdminContentUpdateRequest(BaseModel):
    title: str
    content: dict


# --- Dashboard Analytics ---
@router.get("/dashboard")
def get_admin_dashboard(db: Session = Depends(get_db)):
    total_students = db.query(func.count(User.id)).filter(User.role == "student").scalar() or 0
    active_students = (
        db.query(func.count(User.id)).filter(User.role == "student", User.is_active.is_(True)).scalar() or 0
    )
    completed_assessments = db.query(func.count(AssessmentResult.id)).scalar() or 0
    resume_generations = (
        db.query(func.count(ResumeVersion.id)).filter(ResumeVersion.ai_generated.is_(True)).scalar() or 0
    )
    total_resumes = db.query(func.count(Resume.id)).scalar() or 0
    published_portfolios = (
        db.query(func.count(Portfolio.id)).filter(Portfolio.is_published.is_(True)).scalar() or 0
    )
    career_recommendations = db.query(func.count(CareerRecommendation.id)).scalar() or 0

    colleges_count = db.query(func.count(College.id)).scalar() or 0
    careers_count = db.query(func.count(Career.id)).scalar() or 0
    jobs_count = db.query(func.count(JobOpportunity.id)).scalar() or 0
    quiz_count = db.query(func.count(QuizQuestion.id)).scalar() or 0

    return {
        "metrics": {
            "total_registered_students": total_students,
            "active_students": active_students,
            "completed_assessments": completed_assessments,
            "resume_generations": resume_generations,
            "total_resumes": total_resumes,
            "published_portfolios": published_portfolios,
            "career_recommendations": career_recommendations,
            "colleges_count": colleges_count,
            "careers_count": careers_count,
            "jobs_count": jobs_count,
            "quiz_questions_count": quiz_count,
        },
        "chart_summary": [
            {"label": "Students", "count": total_students},
            {"label": "Assessments", "count": completed_assessments},
            {"label": "Resumes", "count": total_resumes},
            {"label": "Portfolios", "count": published_portfolios},
            {"label": "Recommendations", "count": career_recommendations},
        ],
    }


# --- Student Management ---
@router.get("/students")
def list_students(
    q: Optional[str] = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    db: Session = Depends(get_db),
):
    query = db.query(User).filter(User.role == "student")
    if q:
        term = f"%{q.strip()}%"
        query = query.filter(User.full_name.ilike(term) | User.email.ilike(term))
    total = query.count()
    users = (
        query.order_by(User.created_at.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
        .all()
    )
    items = []
    for u in users:
        prof = db.query(StudentProfile).filter(StudentProfile.user_id == u.id).first()
        items.append(
            {
                "id": str(u.id),
                "full_name": u.full_name,
                "email": u.email,
                "is_active": u.is_active,
                "college_name": prof.college_name if prof else None,
                "degree": prof.degree if prof else None,
                "department": prof.department if prof else None,
                "graduation_year": prof.graduation_year if prof else None,
                "profile_completion": prof.profile_completion if prof else 0,
                "created_at": u.created_at.isoformat(),
            }
        )
    return {"total": total, "page": page, "page_size": page_size, "items": items}


@router.patch("/students/{student_id}/status")
def toggle_student_status(
    student_id: uuid.UUID,
    payload: StudentStatusRequest,
    db: Session = Depends(get_db),
):
    student = db.query(User).filter(User.id == student_id, User.role == "student").first()
    if not student:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Student not found.")
    student.is_active = payload.is_active
    db.commit()
    return {"id": str(student.id), "is_active": student.is_active}


@router.get("/students/export")
def export_students_csv(db: Session = Depends(get_db)):
    students = db.query(User).filter(User.role == "student").order_by(User.created_at.desc()).all()
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(["ID", "Full Name", "Email", "Active", "College", "Degree", "Department", "Graduation Year", "Profile %"])
    for u in students:
        prof = db.query(StudentProfile).filter(StudentProfile.user_id == u.id).first()
        writer.writerow([
            str(u.id),
            u.full_name,
            u.email,
            u.is_active,
            prof.college_name if prof else "",
            prof.degree if prof else "",
            prof.department if prof else "",
            prof.graduation_year if prof else "",
            prof.profile_completion if prof else 0,
        ])
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="students_report.csv"'},
    )


# --- Colleges, Departments & Fees CRUD ---
@router.post("/colleges", status_code=status.HTTP_201_CREATED)
def create_college(payload: AdminCollegeRequest, db: Session = Depends(get_db)):
    slug = _slugify(payload.name)
    if db.query(College).filter((College.name == payload.name) | (College.slug == slug)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="College already exists.")
    college = College(slug=slug, **payload.model_dump())
    db.add(college)
    db.commit()
    db.refresh(college)
    return {"id": str(college.id), "name": college.name}


@router.put("/colleges/{college_id}")
def update_college(college_id: uuid.UUID, payload: AdminCollegeRequest, db: Session = Depends(get_db)):
    college = db.query(College).filter(College.id == college_id).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found.")
    for k, v in payload.model_dump().items():
        setattr(college, k, v)
    db.commit()
    return {"id": str(college.id), "name": college.name}


@router.delete("/colleges/{college_id}")
def delete_college(college_id: uuid.UUID, db: Session = Depends(get_db)):
    college = db.query(College).filter(College.id == college_id).first()
    if not college:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="College not found.")
    db.delete(college)
    db.commit()
    return {"deleted": True}


@router.post("/departments", status_code=status.HTTP_201_CREATED)
def create_department(payload: AdminDepartmentRequest, db: Session = Depends(get_db)):
    dept = Department(**payload.model_dump())
    db.add(dept)
    db.commit()
    db.refresh(dept)
    return {"id": str(dept.id), "name": dept.name}


@router.delete("/departments/{department_id}")
def delete_department(department_id: uuid.UUID, db: Session = Depends(get_db)):
    dept = db.query(Department).filter(Department.id == department_id).first()
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found.")
    db.delete(dept)
    db.commit()
    return {"deleted": True}


@router.post("/fees", status_code=status.HTTP_201_CREATED)
def create_fee(payload: AdminFeeRequest, db: Session = Depends(get_db)):
    fee = CollegeFee(**payload.model_dump())
    db.add(fee)
    db.commit()
    db.refresh(fee)
    return {"id": str(fee.id), "program_name": fee.program_name}


@router.delete("/fees/{fee_id}")
def delete_fee(fee_id: uuid.UUID, db: Session = Depends(get_db)):
    fee = db.query(CollegeFee).filter(CollegeFee.id == fee_id).first()
    if not fee:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Fee record not found.")
    db.delete(fee)
    db.commit()
    return {"deleted": True}


# --- Careers & Skills CRUD ---
@router.post("/careers", status_code=status.HTTP_201_CREATED)
def create_career(payload: AdminCareerRequest, db: Session = Depends(get_db)):
    slug = _slugify(payload.title)
    if db.query(Career).filter((Career.title == payload.title) | (Career.slug == slug)).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Career already exists.")
    career = Career(
        slug=slug,
        learning_resources=[],
        trait_profile={payload.category: 1.0},
        **payload.model_dump(),
    )
    db.add(career)
    db.commit()
    db.refresh(career)
    return {"id": str(career.id), "title": career.title}


@router.put("/careers/{career_id}")
def update_career(career_id: uuid.UUID, payload: AdminCareerRequest, db: Session = Depends(get_db)):
    career = db.query(Career).filter(Career.id == career_id).first()
    if not career:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Career not found.")
    for k, v in payload.model_dump().items():
        setattr(career, k, v)
    db.commit()
    return {"id": str(career.id), "title": career.title}


@router.delete("/careers/{career_id}")
def delete_career(career_id: uuid.UUID, db: Session = Depends(get_db)):
    career = db.query(Career).filter(Career.id == career_id).first()
    if not career:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Career not found.")
    db.delete(career)
    db.commit()
    return {"deleted": True}


@router.get("/skills")
def list_all_skills(db: Session = Depends(get_db)):
    skills = db.query(Skill).order_by(Skill.category, Skill.name).all()
    return {
        "items": [
            {
                "id": str(s.id),
                "name": s.name,
                "category": s.category,
                "skill_type": s.skill_type,
                "description": s.description,
            }
            for s in skills
        ]
    }


@router.post("/skills", status_code=status.HTTP_201_CREATED)
def create_skill(payload: AdminSkillRequest, db: Session = Depends(get_db)):
    if db.query(Skill).filter(Skill.name.ilike(payload.name.strip())).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Skill already exists.")
    sk = Skill(**payload.model_dump())
    db.add(sk)
    db.commit()
    db.refresh(sk)
    return {"id": str(sk.id), "name": sk.name}


@router.delete("/skills/{skill_id}")
def delete_skill(skill_id: uuid.UUID, db: Session = Depends(get_db)):
    sk = db.query(Skill).filter(Skill.id == skill_id).first()
    if not sk:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Skill not found.")
    db.delete(sk)
    db.commit()
    return {"deleted": True}


# --- Questions CRUD ---
@router.get("/quiz-questions")
def list_quiz_questions(db: Session = Depends(get_db)):
    rows = db.query(QuizQuestion).order_by(QuizQuestion.category, QuizQuestion.created_at.desc()).all()
    return {
        "items": [
            {
                "id": str(q.id),
                "category": q.category,
                "difficulty": q.difficulty,
                "question_text": q.question_text,
                "options": q.options,
                "correct_option_index": q.correct_option_index,
                "explanation": q.explanation,
                "topic_tag": q.topic_tag,
            }
            for q in rows
        ]
    }


@router.post("/quiz-questions", status_code=status.HTTP_201_CREATED)
def create_quiz_question(payload: AdminQuizQuestionRequest, db: Session = Depends(get_db)):
    q = QuizQuestion(**payload.model_dump(), is_active=True)
    db.add(q)
    db.commit()
    db.refresh(q)
    return {"id": str(q.id), "question_text": q.question_text}


@router.delete("/quiz-questions/{question_id}")
def delete_quiz_question(question_id: uuid.UUID, db: Session = Depends(get_db)):
    q = db.query(QuizQuestion).filter(QuizQuestion.id == question_id).first()
    if not q:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Quiz question not found.")
    db.delete(q)
    db.commit()
    return {"deleted": True}


@router.post("/assessment-questions", status_code=status.HTTP_201_CREATED)
def create_assessment_question(payload: AdminAssessmentQuestionRequest, db: Session = Depends(get_db)):
    assessment = db.query(Assessment).filter(Assessment.id == payload.assessment_id).first()
    if not assessment:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Assessment not found.")
    q = AssessmentQuestion(
        assessment_id=payload.assessment_id,
        category=payload.category,
        question_text=payload.question_text,
        question_type=payload.question_type,
        order_index=payload.order_index,
        weight=payload.weight,
        is_required=True,
    )
    db.add(q)
    db.flush()
    for idx, opt in enumerate(payload.options, start=1):
        db.add(
            AssessmentOption(
                question_id=q.id,
                option_text=opt.get("option_text", ""),
                option_value=opt.get("option_value", f"opt_{idx}"),
                order_index=idx,
                trait_weights=opt.get("trait_weights", {}),
            )
        )
    db.commit()
    return {"id": str(q.id), "question_text": q.question_text}


@router.delete("/assessment-questions/{question_id}")
def delete_assessment_question(question_id: uuid.UUID, db: Session = Depends(get_db)):
    q = db.query(AssessmentQuestion).filter(AssessmentQuestion.id == question_id).first()
    if not q:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Question not found.")
    db.delete(q)
    db.commit()
    return {"deleted": True}


# --- Jobs & Platform Content CRUD ---
@router.post("/jobs", status_code=status.HTTP_201_CREATED)
def create_job(payload: AdminJobRequest, db: Session = Depends(get_db)):
    job = JobOpportunity(**payload.model_dump())
    db.add(job)
    db.commit()
    db.refresh(job)
    return {"id": str(job.id), "title": job.title}


@router.put("/jobs/{job_id}")
def update_job(job_id: uuid.UUID, payload: AdminJobRequest, db: Session = Depends(get_db)):
    job = db.query(JobOpportunity).filter(JobOpportunity.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    for k, v in payload.model_dump().items():
        setattr(job, k, v)
    db.commit()
    return {"id": str(job.id), "title": job.title}


@router.delete("/jobs/{job_id}")
def delete_job(job_id: uuid.UUID, db: Session = Depends(get_db)):
    job = db.query(JobOpportunity).filter(JobOpportunity.id == job_id).first()
    if not job:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job not found.")
    db.delete(job)
    db.commit()
    return {"deleted": True}


@router.get("/contents")
def list_platform_contents(db: Session = Depends(get_db)):
    rows = db.query(PlatformContent).all()
    return {
        "items": [
            {"key": r.key, "title": r.title, "content": r.content, "is_published": r.is_published}
            for r in rows
        ]
    }


@router.put("/contents/{key}")
def update_platform_content(
    key: str,
    payload: AdminContentUpdateRequest,
    db: Session = Depends(get_db),
):
    row = db.query(PlatformContent).filter(PlatformContent.key == key).first()
    if not row:
        row = PlatformContent(key=key, title=payload.title, content=payload.content, is_published=True)
        db.add(row)
    else:
        row.title = payload.title
        row.content = payload.content
    db.commit()
    return {"key": row.key, "title": row.title}
