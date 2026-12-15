import re
from typing import Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_db
from app.models import (
    ActivityLog,
    JobDescription,
    JobMatch,
    Resume,
    ResumeVersion,
    Skill,
    StudentProfile,
    StudentSkill,
    User,
)
from app.services.ai_service import generate_resume_assistance
from app.services.ats_service import extract_keywords

router = APIRouter(prefix="/job-matches", tags=["Job Matching"])


class JobMatchAnalyzeRequest(BaseModel):
    title: str = Field(..., min_length=2, max_length=200)
    company: Optional[str] = Field(default=None, max_length=200)
    job_description: str = Field(..., min_length=30)
    resume_id: Optional[uuid.UUID] = None


def _extract_qualifications(text: str) -> list[str]:
    quals = []
    for line in text.splitlines():
        low = line.lower()
        if any(k in low for k in ["bachelor", "b.tech", "b.e", "master", "degree", "computer science", "graduation", "diploma"]):
            cleaned = line.strip(" -*\t")
            if cleaned:
                quals.append(cleaned[:180])
    return quals[:5] or ["Relevant undergraduate degree or equivalent project portfolio"]


def _extract_experience_req(text: str) -> str:
    m = re.search(r"(\d+\s*[-to]+\s*\d+\s*years?|\d+\+?\s*years?|fresher|entry[- ]level|intern)", text, re.IGNORECASE)
    return m.group(0) if m else "Entry level / not explicitly specified"


@router.post("/analyze")
def analyze_job_match(
    payload: JobMatchAnalyzeRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Compare a job description against student profile and optional selected resume."""
    jd_skills = extract_keywords(payload.job_description)
    jd_quals = _extract_qualifications(payload.job_description)
    exp_req = _extract_experience_req(payload.job_description)

    jd = JobDescription(
        user_id=current_user.id,
        title=payload.title.strip(),
        company=payload.company.strip() if payload.company else None,
        raw_text=payload.job_description.strip(),
        extracted_skills=jd_skills,
        extracted_qualifications=jd_quals,
        experience_requirement=exp_req,
    )
    db.add(jd)
    db.flush()

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    st_skills = (
        db.query(StudentSkill, Skill)
        .join(Skill, Skill.id == StudentSkill.skill_id)
        .filter(StudentSkill.user_id == current_user.id)
        .all()
    )
    profile_skill_map = {sk.name.lower(): (sk.name, ss.proficiency_level) for ss, sk in st_skills}

    resume = None
    resume_text = ""
    if payload.resume_id:
        resume = (
            db.query(Resume)
            .filter(Resume.id == payload.resume_id, Resume.user_id == current_user.id)
            .first()
        )
        if not resume:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected resume not found.")
        resume_text = str(resume.content).lower() + " " + (resume.summary_text or "").lower()

    matched_skills = []
    partial_skills = []
    missing_skills = []

    for req_sk in jd_skills:
        low = req_sk.lower()
        in_profile = any(low in pk or pk in low for pk in profile_skill_map.keys())
        in_resume = low in resume_text if resume_text else False

        if in_profile and (not resume_text or in_resume):
            matched_skills.append(req_sk)
        elif in_profile or in_resume:
            partial_skills.append(req_sk)
        else:
            missing_skills.append(req_sk)

    total_req = len(jd_skills) or 1
    skill_score = ((len(matched_skills) + 0.5 * len(partial_skills)) / total_req) * 75.0

    # Education check (15 pts)
    deg_text = f"{profile.degree or ''} {profile.department or ''}".lower() if profile else ""
    edu_compat = "Strong match" if deg_text else "Verify degree alignment"
    edu_pts = 15.0 if deg_text else 8.0

    # Experience check (10 pts)
    has_exp = bool(resume and (resume.content.get("experience") or resume.content.get("projects")))
    if "intern" in exp_req.lower() or "entry" in exp_req.lower() or "fresher" in exp_req.lower():
        exp_compat = "Aligned for student / entry-level role"
        exp_pts = 10.0
    elif has_exp:
        exp_compat = "Projects/internships present — verify years requirement"
        exp_pts = 7.0
    else:
        exp_compat = "Add projects or internships to strengthen practical readiness"
        exp_pts = 4.0

    overall_score = round(min(skill_score + edu_pts + exp_pts, 100.0), 1)

    improvements = []
    if partial_skills:
        improvements.append(
            f"Highlight these skills you already have more visibly on your resume: {', '.join(partial_skills[:5])}."
        )
    if missing_skills:
        improvements.append(
            f"Build projects or coursework covering missing requirements: {', '.join(missing_skills[:5])}."
        )
    if not resume:
        improvements.append("Select a resume from the Resume Builder to check keyword alignment in context.")

    learning_suggestions = [
        {"skill": sk, "suggestion": f"Practice {sk} fundamentals and build a documented mini-project."}
        for sk in missing_skills[:5]
    ]

    match_rec = JobMatch(
        user_id=current_user.id,
        job_description_id=jd.id,
        resume_id=resume.id if resume else None,
        overall_match_score=overall_score,
        matched_skills=matched_skills,
        partial_skills=partial_skills,
        missing_skills=missing_skills,
        education_compatibility=edu_compat,
        experience_compatibility=exp_compat,
        suggested_improvements=improvements,
        learning_suggestions=learning_suggestions,
    )
    db.add(match_rec)
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="job_match_analyzed",
            entity_type="job_match",
            entity_id=str(match_rec.id),
            details=f"Analyzed JD '{jd.title}' ({overall_score}% match).",
        )
    )
    db.commit()
    db.refresh(match_rec)

    return {
        "id": str(match_rec.id),
        "job_title": jd.title,
        "company": jd.company,
        "overall_match_score": match_rec.overall_match_score,
        "extracted_qualifications": jd.extracted_qualifications,
        "experience_requirement": jd.experience_requirement,
        "matched_skills": match_rec.matched_skills,
        "partial_skills": match_rec.partial_skills,
        "missing_skills": match_rec.missing_skills,
        "education_compatibility": match_rec.education_compatibility,
        "experience_compatibility": match_rec.experience_compatibility,
        "suggested_improvements": match_rec.suggested_improvements,
        "learning_suggestions": match_rec.learning_suggestions,
        "resume_id": str(resume.id) if resume else None,
        "created_at": match_rec.created_at.isoformat(),
    }


@router.get("/history")
def get_job_match_history(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    rows = (
        db.query(JobMatch, JobDescription)
        .join(JobDescription, JobDescription.id == JobMatch.job_description_id)
        .filter(JobMatch.user_id == current_user.id)
        .order_by(JobMatch.created_at.desc())
        .all()
    )
    return {
        "items": [
            {
                "id": str(m.id),
                "job_title": jd.title,
                "company": jd.company,
                "overall_match_score": m.overall_match_score,
                "matched_skills": m.matched_skills,
                "partial_skills": m.partial_skills,
                "missing_skills": m.missing_skills,
                "education_compatibility": m.education_compatibility,
                "experience_compatibility": m.experience_compatibility,
                "suggested_improvements": m.suggested_improvements,
                "learning_suggestions": m.learning_suggestions,
                "resume_id": str(m.resume_id) if m.resume_id else None,
                "created_at": m.created_at.isoformat(),
            }
            for m, jd in rows
        ]
    }


@router.post("/{match_id}/tailor-resume")
async def create_tailored_resume_from_match(
    match_id: uuid.UUID,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    """Generate a tailored resume version from an existing job match without inventing facts."""
    row = (
        db.query(JobMatch, JobDescription)
        .join(JobDescription, JobDescription.id == JobMatch.job_description_id)
        .filter(JobMatch.id == match_id, JobMatch.user_id == current_user.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Job match record not found.")

    match_rec, jd = row
    base_resume = None
    if match_rec.resume_id:
        base_resume = db.query(Resume).filter(Resume.id == match_rec.resume_id).first()
    if not base_resume:
        base_resume = (
            db.query(Resume)
            .filter(Resume.user_id == current_user.id)
            .order_by(Resume.updated_at.desc())
            .first()
        )
    if not base_resume:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please create a base resume in Resume Builder first.",
        )

    ai_out = await generate_resume_assistance(base_resume.content, jd.title)
    new_resume = Resume(
        user_id=current_user.id,
        title=f"{base_resume.title} — {jd.title}",
        target_role=jd.title,
        template_name=base_resume.template_name,
        summary_text=ai_out.get("summary_text") or base_resume.summary_text,
        content=base_resume.content,
        completion_score=base_resume.completion_score,
        is_primary=False,
    )
    db.add(new_resume)
    db.flush()
    db.add(
        ResumeVersion(
            resume_id=new_resume.id,
            version_number=1,
            label=f"Tailored for {jd.title}",
            snapshot_content=base_resume.content,
            ai_generated=True,
        )
    )
    db.commit()
    db.refresh(new_resume)

    return {"new_resume_id": str(new_resume.id), "title": new_resume.title}
