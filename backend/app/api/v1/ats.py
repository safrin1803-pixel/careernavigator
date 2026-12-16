import os
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.config import settings
from app.core.database import get_db
from app.models import ActivityLog, Resume, ResumeAnalysis, User
from app.services.ats_service import analyze_resume_ats, extract_text_from_upload

router = APIRouter(prefix="/ats", tags=["ATS Analyzer"])

ALLOWED_EXTENSIONS = {".pdf", ".docx"}


def _resume_content_to_text(resume: Resume) -> str:
    c = resume.content or {}
    parts = [resume.title, resume.target_role or "", resume.summary_text or ""]
    personal = c.get("personal", {})
    parts.extend(str(v) for v in personal.values() if v)
    skills = c.get("skills", {})
    if isinstance(skills, dict):
        for k, vals in skills.items():
            if vals:
                parts.append(f"Skills {k}: {', '.join(vals) if isinstance(vals, list) else vals}")
    for ed in c.get("education", []):
        parts.append(f"Education: {ed.get('degree','')} {ed.get('department','')} {ed.get('institution','')}")
    for ex in c.get("experience", []):
        parts.append(f"Experience: {ex.get('position','')} {ex.get('organization','')} {' '.join(ex.get('responsibilities', []))}")
    for pr in c.get("projects", []):
        parts.append(f"Projects: {pr.get('name','')} {pr.get('description','')} {' '.join(pr.get('responsibilities', []))}")
    return "\n".join(parts)


@router.post("/analyze")
async def analyze_ats(
    file: Optional[UploadFile] = File(default=None),
    resume_id: Optional[str] = Form(default=None),
    job_description: str = Form(default=""),
    target_role: str = Form(default=""),
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Analyze an uploaded PDF/DOCX resume or saved builder resume against ATS criteria."""
    extracted_text = ""
    stored_path = None
    file_name = None
    linked_resume_uuid = None

    if file and file.filename:
        ext = os.path.splitext(file.filename)[1].lower()
        if ext not in ALLOWED_EXTENSIONS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only .pdf and .docx files are supported.",
            )
        raw_bytes = await file.read()
        max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
        if len(raw_bytes) > max_bytes:
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_ENTITY_TOO_LARGE
                if hasattr(status, "HTTP_413_CONTENT_ENTITY_TOO_LARGE")
                else 413,
                detail=f"File exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB.",
            )
        if not raw_bytes:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Uploaded file is empty.")

        try:
            extracted_text = extract_text_from_upload(file.filename, raw_bytes)
        except Exception as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Could not extract readable text from file: {exc}",
            )

        os.makedirs(settings.effective_upload_dir, exist_ok=True)
        safe_filename = f"{current_user.id}_{uuid.uuid4().hex}{ext}"
        stored_path = os.path.join(settings.effective_upload_dir, safe_filename)
        with open(stored_path, "wb") as out_f:
            out_f.write(raw_bytes)
        file_name = os.path.basename(file.filename)

    elif resume_id:
        try:
            linked_resume_uuid = uuid.UUID(resume_id)
        except ValueError:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid resume ID.")
        resume = (
            db.query(Resume)
            .filter(Resume.id == linked_resume_uuid, Resume.user_id == current_user.id)
            .first()
        )
        if not resume:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Resume not found.")
        extracted_text = _resume_content_to_text(resume)
        file_name = f"{resume.title} (Builder)"
    else:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Please upload a PDF/DOCX file or select an existing resume.",
        )

    if not extracted_text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No readable text found in the provided resume.",
        )

    metrics = analyze_resume_ats(
        resume_text=extracted_text,
        job_description=job_description,
        target_role=target_role,
    )

    analysis = ResumeAnalysis(
        user_id=current_user.id,
        resume_id=linked_resume_uuid,
        file_name=file_name,
        stored_file_path=stored_path,
        target_role=target_role or None,
        job_description_text=job_description or None,
        extracted_text=extracted_text[:15000],
        compatibility_score=metrics["compatibility_score"],
        skills_match_pct=metrics["skills_match_pct"],
        matched_keywords=metrics["matched_keywords"],
        missing_keywords=metrics["missing_keywords"],
        missing_sections=metrics["missing_sections"],
        formatting_concerns=metrics["formatting_concerns"],
        recommendations=metrics["recommendations"],
        scoring_criteria=metrics["scoring_criteria"],
    )
    db.add(analysis)
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="ats_analysis_run",
            entity_type="resume_analysis",
            entity_id=str(analysis.id),
            details=f"Ran ATS analysis ({metrics['compatibility_score']}% compatibility).",
        )
    )
    db.commit()
    db.refresh(analysis)

    return {
        "id": str(analysis.id),
        "file_name": analysis.file_name,
        "target_role": analysis.target_role,
        "compatibility_score": analysis.compatibility_score,
        "skills_match_pct": analysis.skills_match_pct,
        "matched_keywords": analysis.matched_keywords,
        "missing_keywords": analysis.missing_keywords,
        "missing_sections": analysis.missing_sections,
        "formatting_concerns": analysis.formatting_concerns,
        "recommendations": analysis.recommendations,
        "scoring_criteria": analysis.scoring_criteria,
        "created_at": analysis.created_at.isoformat(),
    }


@router.get("/history")
def get_ats_history(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.user_id == current_user.id)
        .order_by(ResumeAnalysis.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": str(a.id),
                "file_name": a.file_name,
                "target_role": a.target_role,
                "compatibility_score": a.compatibility_score,
                "skills_match_pct": a.skills_match_pct,
                "matched_keywords": a.matched_keywords,
                "missing_keywords": a.missing_keywords,
                "missing_sections": a.missing_sections,
                "formatting_concerns": a.formatting_concerns,
                "recommendations": a.recommendations,
                "scoring_criteria": a.scoring_criteria,
                "created_at": a.created_at.isoformat(),
            }
            for a in rows
        ]
    }


@router.delete("/{analysis_id}")
def delete_ats_analysis(
    analysis_id: uuid.UUID,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    analysis = (
        db.query(ResumeAnalysis)
        .filter(ResumeAnalysis.id == analysis_id, ResumeAnalysis.user_id == current_user.id)
        .first()
    )
    if not analysis:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="ATS analysis not found.")

    if analysis.stored_file_path and os.path.exists(analysis.stored_file_path):
        try:
            os.remove(analysis.stored_file_path)
        except OSError:
            pass

    db.delete(analysis)
    db.commit()
    return {"deleted": True}
