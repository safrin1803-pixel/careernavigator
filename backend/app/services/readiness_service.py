from typing import Any
import uuid

from sqlalchemy.orm import Session

from app.models import (
    AssessmentResult,
    Career,
    CareerSkill,
    JobMatch,
    LearningRoadmap,
    QuizAttempt,
    Resume,
    RoadmapTask,
    Skill,
    StudentProfile,
    StudentRoadmapProgress,
    StudentSkill,
)


def compute_career_readiness(db: Session, user_id: uuid.UUID) -> dict[str, Any]:
    """
    Transparent weighted Career Readiness Score (0-100).
    Explicitly represents preparation progress across documented pillars —
    NOT a statistical probability of hiring.
    """
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    latest_assessment = (
        db.query(AssessmentResult)
        .filter(AssessmentResult.user_id == user_id)
        .order_by(AssessmentResult.created_at.desc())
        .first()
    )
    assessment_score = 100.0 if latest_assessment else 0.0

    # Target career or top recommended career
    target_career = None
    if profile and profile.target_career_id:
        target_career = db.query(Career).filter(Career.id == profile.target_career_id).first()

    # Skill proficiency against target career (or overall student skills)
    student_skills = (
        db.query(StudentSkill, Skill)
        .join(Skill, Skill.id == StudentSkill.skill_id)
        .filter(StudentSkill.user_id == user_id)
        .all()
    )
    student_skill_map = {str(sk.id): (ss.proficiency_level, sk.name, ss.status) for ss, sk in student_skills}

    strengths: list[str] = []
    areas_for_improvement: list[str] = []

    if target_career:
        c_skills = (
            db.query(CareerSkill, Skill)
            .join(Skill, Skill.id == CareerSkill.skill_id)
            .filter(CareerSkill.career_id == target_career.id)
            .all()
        )
        total_w = sum(cs.importance_weight for cs, _ in c_skills) or 1.0
        got_w = 0.0
        for cs, sk in c_skills:
            if str(sk.id) in student_skill_map:
                prof, sname, _ = student_skill_map[str(sk.id)]
                got_w += cs.importance_weight * min(prof / 4.0, 1.0)
                strengths.append(sname)
            else:
                areas_for_improvement.append(f"Acquire skill: {sk.name}")
        skill_proficiency_score = round(min((got_w / total_w) * 100.0, 100.0), 1)
    else:
        completed_cnt = sum(1 for ss, _ in student_skills if ss.status == "completed" or ss.proficiency_level >= 3)
        skill_proficiency_score = round(min((completed_cnt / 6.0) * 100.0, 100.0), 1)
        strengths = [sk.name for ss, sk in student_skills if ss.proficiency_level >= 3][:5]
        if completed_cnt < 4:
            areas_for_improvement.append("Add and master at least 4 core domain skills in your profile.")

    # Roadmap progress
    roadmap_pct = 0.0
    if target_career:
        roadmap = (
            db.query(LearningRoadmap)
            .filter(LearningRoadmap.career_id == target_career.id)
            .order_by(LearningRoadmap.is_template.asc())
            .first()
        )
        if roadmap:
            total_tasks = db.query(RoadmapTask).filter(RoadmapTask.roadmap_id == roadmap.id).count()
            done_tasks = (
                db.query(StudentRoadmapProgress)
                .filter(
                    StudentRoadmapProgress.user_id == user_id,
                    StudentRoadmapProgress.roadmap_id == roadmap.id,
                    StudentRoadmapProgress.is_completed.is_(True),
                )
                .count()
            )
            if total_tasks > 0:
                roadmap_pct = round((done_tasks / total_tasks) * 100.0, 1)
    else:
        done_any = (
            db.query(StudentRoadmapProgress)
            .filter(StudentRoadmapProgress.user_id == user_id, StudentRoadmapProgress.is_completed.is_(True))
            .count()
        )
        roadmap_pct = round(min((done_any / 4.0) * 100.0, 100.0), 1)

    # Resume completeness
    best_resume = (
        db.query(Resume)
        .filter(Resume.user_id == user_id)
        .order_by(Resume.completion_score.desc())
        .first()
    )
    resume_score = float(best_resume.completion_score) if best_resume else 0.0

    # Job compatibility
    latest_match = (
        db.query(JobMatch)
        .filter(JobMatch.user_id == user_id)
        .order_by(JobMatch.created_at.desc())
        .first()
    )
    job_compat_score = float(latest_match.overall_match_score) if latest_match else 0.0

    # Practice quiz performance
    attempts = db.query(QuizAttempt).filter(QuizAttempt.user_id == user_id).all()
    if attempts:
        practice_score = round(sum(a.score_percentage for a in attempts) / len(attempts), 1)
    else:
        practice_score = 0.0

    # Weighted overall readiness
    weights = {
        "assessment_completion": (assessment_score, 0.15),
        "skill_proficiency": (skill_proficiency_score, 0.25),
        "roadmap_progress": (roadmap_pct, 0.20),
        "resume_completeness": (resume_score, 0.15),
        "job_compatibility": (job_compat_score, 0.10),
        "practice_performance": (practice_score, 0.15),
    }

    overall = round(sum(val * w for val, w in weights.values()), 1)

    next_actions: list[str] = []
    if assessment_score == 0:
        next_actions.append("Complete the Smart Career Assessment to unlock tailored recommendations.")
    if roadmap_pct < 50:
        next_actions.append("Progress through your career learning roadmap milestones.")
    if resume_score < 70:
        next_actions.append("Complete all core sections in the AI Resume Builder.")
    if job_compat_score == 0:
        next_actions.append("Analyze a target job description in Job Matcher to verify role fit.")
    if practice_score == 0:
        next_actions.append("Take at least one Skill Practice quiz to benchmark core topics.")

    return {
        "overall_readiness_score": overall,
        "disclaimer": "This readiness score summarizes your documented preparation progress across platform modules. It is not a hiring probability or guarantee.",
        "target_career": target_career.title if target_career else None,
        "components": [
            {"key": "assessment_completion", "label": "Assessment Completion", "score": assessment_score, "weight": 15},
            {"key": "skill_proficiency", "label": "Skill Proficiency", "score": skill_proficiency_score, "weight": 25},
            {"key": "roadmap_progress", "label": "Roadmap Progress", "score": roadmap_pct, "weight": 20},
            {"key": "resume_completeness", "label": "Resume Completeness", "score": resume_score, "weight": 15},
            {"key": "job_compatibility", "label": "Job Compatibility", "score": job_compat_score, "weight": 10},
            {"key": "practice_performance", "label": "Practice Quiz Performance", "score": practice_score, "weight": 15},
        ],
        "strengths": strengths[:6],
        "areas_for_improvement": areas_for_improvement[:6],
        "suggested_next_actions": next_actions,
    }
