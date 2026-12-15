from typing import Any, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, Response, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_db
from app.models import (
    ActivityLog,
    EducationDetail,
    Resume,
    ResumeSection,
    ResumeVersion,
    Skill,
    StudentProfile,
    StudentSkill,
    User,
)
from app.services.ai_service import generate_resume_assistance
from app.services.resume_pdf_service import generate_resume_pdf

router = APIRouter(prefix="/resumes", tags=["Resumes"])

DEFAULT_SECTION_ORDER = [
    ("summary", "Professional Summary"),
    ("skills", "Technical & Soft Skills"),
    ("education", "Education"),
    ("projects", "Projects"),
    ("experience", "Experience"),
    ("certifications", "Certifications & Achievements"),
    ("additional", "Additional Information"),
]


class ResumeCreateRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    target_role: Optional[str] = Field(default=None, max_length=150)
    template_name: str = Field(default="Modern Professional", max_length=80)
    summary_text: Optional[str] = None
    content: Optional[dict[str, Any]] = None
    section_order: Optional[list[dict[str, Any]]] = None


class ResumeUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=2, max_length=200)
    target_role: Optional[str] = Field(default=None, max_length=150)
    template_name: Optional[str] = Field(default=None, max_length=80)
    summary_text: Optional[str] = None
    content: Optional[dict[str, Any]] = None
    section_order: Optional[list[dict[str, Any]]] = None
    is_primary: Optional[bool] = None


def _compute_resume_completion(summary_text: Optional[str], content: dict[str, Any]) -> int:
    personal = content.get("personal", {})
    skills = content.get("skills", {})
    has_skills = any(bool(skills.get(k)) for k in skills) if isinstance(skills, dict) else False
    checks = [
        bool(personal.get("full_name") and personal.get("email")),
        bool(personal.get("phone") or personal.get("linkedin_url") or personal.get("github_url")),
        bool(summary_text and len(summary_text.strip()) > 20),
        bool(content.get("education")),
        has_skills,
        bool(content.get("projects")),
        bool(content.get("experience") or content.get("certifications")),
    ]
    return int(round((sum(1 for c in checks if c) / len(checks)) * 100))


def _prefill_from_profile(db: Session, user: User) -> dict[str, Any]:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    edus = db.query(EducationDetail).filter(EducationDetail.user_id == user.id).all()
    st_skills = (
        db.query(StudentSkill, Skill)
        .join(Skill, Skill.id == StudentSkill.skill_id)
        .filter(StudentSkill.user_id == user.id)
        .all()
    )

    langs, fws, dbs, tools, other, soft = [], [], [], [], [], []
    for _, sk in st_skills:
        if sk.skill_type == "soft":
            soft.append(sk.name)
        elif sk.category == "Programming Languages":
            langs.append(sk.name)
        elif sk.category == "Frameworks":
            fws.append(sk.name)
        elif sk.category == "Databases":
            dbs.append(sk.name)
        elif sk.category in ("Developer Tools", "Cloud & DevOps"):
            tools.append(sk.name)
        else:
            other.append(sk.name)

    return {
        "personal": {
            "full_name": user.full_name,
            "email": user.email,
            "phone": profile.phone if profile else "",
            "location": profile.location if profile else "",
            "linkedin_url": profile.linkedin_url if profile else "",
            "github_url": profile.github_url if profile else "",
            "portfolio_url": profile.portfolio_url if profile else "",
        },
        "education": [
            {
                "degree": e.degree,
                "department": e.department or "",
                "institution": e.institution,
                "graduation_year": e.graduation_year,
                "cgpa_or_percentage": e.cgpa_or_percentage or "",
                "relevant_coursework": e.relevant_coursework or "",
            }
            for e in edus
        ],
        "skills": {
            "programming_languages": langs,
            "frameworks": fws,
            "databases": dbs,
            "developer_tools": tools,
            "other_technical": other,
            "soft_skills": soft,
        },
        "projects": [],
        "experience": [],
        "certifications": [],
        "additional": {
            "languages": profile.languages if profile and profile.languages else [],
            "interests": profile.interests if profile and profile.interests else [],
            "volunteer": "",
            "publications": "",
        },
    }


def _serialize_resume(resume: Resume) -> dict:
    return {
        "id": str(resume.id),
        "title": resume.title,
        "target_role": resume.target_role,
        "template_name": resume.template_name,
        "summary_text": resume.summary_text,
        "content": resume.content,
        "completion_score": resume.completion_score,
        "is_primary": resume.is_primary,
        "created_at": resume.created_at.isoformat(),
        "updated_at": resume.updated_at.isoformat(),
        "sections": [
            {
                "id": str(s.id),
                "section_key": s.section_key,
                "section_title": s.section_title,
                "order_index": s.order_index,
                "is_visible": s.is_visible,
            }
            for s in resume.sections
        ],
        "versions": [
            {
                "id": str(v.id),
                "version_number": v.version_number,
                "label": v.label,
                "ai_generated": v.ai_generated,
                "created_at": v.created_at.isoformat(),
            }
            for v in sorted(resume.versions, key=lambda x: x.version_number, reverse=True)
        ],
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_resume(
    payload: ResumeCreateRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Create a new resume pre-filled from centralized student profile when content is omitted."""
    content = payload.content if payload.content is not None else _prefill_from_profile(db, current_user)
    completion = _compute_resume_completion(payload.summary_text, content)

    resume = Resume(
        user_id=current_user.id,
        title=payload.title.strip(),
        target_role=payload.target_role,
        template_name=payload.template_name,
        summary_text=payload.summary_text or "",
        content=content,
        completion_score=completion,
        is_primary=db.query(Resume).filter(Resume.user_id == current_user.id).count() == 0,
    )
    db.add(resume)
    db.flush()

    sections_cfg = payload.section_order or [
        {"section_key": k, "section_title": t, "order_index": idx, "is_visible": True}
        for idx, (k, t) in enumerate(DEFAULT_SECTION_ORDER, start=1)
    ]
    for s in sections_cfg:
        db.add(
            ResumeSection(
                resume_id=resume.id,
                section_key=s["section_key"],
                section_title=s["section_title"],
                order_index=s.get("order_index", 1),
                is_visible=s.get("is_visible", True),
                items=[],
            )
        )

    db.add(
        ResumeVersion(
            resume_id=resume.id,
            version_number=1,
            label="Initial Draft",
            snapshot_content=content,
            ai_generated=False,
        )
    )
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="resume_created",
            entity_type="resume",
            entity_id=str(resume.id),
            details=f"Created resume '{resume.title}'.",
        )
    )
    db.commit()
    db.refresh(resume)
    return _serialize_resume(resume)


@router.get("")
def list_resumes(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(Resume)
        .filter(Resume.user_id == current_user.id)
        .order_by(Resume.updated_at.desc())
        .all()
    )
    return {"items": [_serialize_resume(r) for r in rows]}


@router.get("/{resume_id}")
def get_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
    return _serialize_resume(resume)


@router.put("/{resume_id}")
def update_resume(
    resume_id: uuid.UUID,
    payload: ResumeUpdateRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    if payload.title is not None:
        resume.title = payload.title.strip()
    if payload.target_role is not None:
        resume.target_role = payload.target_role
    if payload.template_name is not None:
        resume.template_name = payload.template_name
    if payload.summary_text is not None:
        resume.summary_text = payload.summary_text
    if payload.content is not None:
        resume.content = payload.content
    if payload.is_primary is True:
        db.query(Resume).filter(Resume.user_id == current_user.id).update({"is_primary": False})
        resume.is_primary = True

    if payload.section_order is not None:
        db.query(ResumeSection).filter(ResumeSection.resume_id == resume.id).delete()
        for idx, s in enumerate(payload.section_order, start=1):
            db.add(
                ResumeSection(
                    resume_id=resume.id,
                    section_key=s["section_key"],
                    section_title=s["section_title"],
                    order_index=s.get("order_index", idx),
                    is_visible=s.get("is_visible", True),
                    items=[],
                )
            )

    resume.completion_score = _compute_resume_completion(resume.summary_text, resume.content)
    db.commit()
    db.refresh(resume)
    return _serialize_resume(resume)


@router.delete("/{resume_id}")
def delete_resume(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
    db.delete(resume)
    db.commit()
    return {"deleted": True}


@router.post("/{resume_id}/generate")
async def ai_generate_resume_content(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Improve wording, summary, and bullet points strictly from student-provided facts."""
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    ai_result = await generate_resume_assistance(
        resume.content, resume.target_role or "Software & Technology"
    )

    updated_content = dict(resume.content)
    if ai_result.get("polished_projects"):
        updated_content["projects"] = ai_result["polished_projects"]
    if ai_result.get("polished_experience"):
        updated_content["experience"] = ai_result["polished_experience"]

    resume.summary_text = ai_result.get("summary_text") or resume.summary_text
    resume.content = updated_content
    resume.completion_score = _compute_resume_completion(resume.summary_text, resume.content)

    next_ver = (max((v.version_number for v in resume.versions), default=0)) + 1
    db.add(
        ResumeVersion(
            resume_id=resume.id,
            version_number=next_ver,
            label=f"AI Polished v{next_ver}",
            snapshot_content=updated_content,
            ai_generated=True,
        )
    )
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="resume_ai_generated",
            entity_type="resume",
            entity_id=str(resume.id),
            details=f"Polished resume '{resume.title}' ({ai_result.get('mode')}).",
        )
    )
    db.commit()
    db.refresh(resume)

    return {
        "resume": _serialize_resume(resume),
        "ai_assistance": {
            "mode": ai_result.get("mode"),
            "suggested_keywords": ai_result.get("suggested_keywords", []),
            "missing_prompts": ai_result.get("missing_prompts", []),
            "disclaimer": ai_result.get("disclaimer"),
        },
    }


@router.get("/{resume_id}/download")
def download_resume_pdf(
    resume_id: uuid.UUID,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Generate and stream a formatted PDF resume."""
    resume = (
        db.query(Resume)
        .filter(Resume.id == resume_id, Resume.user_id == current_user.id)
        .first()
    )
    if not resume:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")

    pdf_bytes = generate_resume_pdf(
        resume_title=resume.title,
        template_name=resume.template_name,
        summary_text=resume.summary_text or "",
        content=resume.content or {},
    )
    safe_name = "".join(c if c.isalnum() or c in "-_" else "_" for c in resume.title)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{safe_name}.pdf"'},
    )
