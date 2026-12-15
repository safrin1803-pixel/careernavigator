from typing import Any
import uuid

from sqlalchemy.orm import Session

from app.models import (
    Assessment,
    AssessmentResult,
    Career,
    CareerRecommendation,
    CareerSkill,
    LearningRoadmap,
    Skill,
    StudentProfile,
    StudentSkill,
)


def compute_and_save_recommendations(
    db: Session,
    user_id: uuid.UUID,
    assessment_result: AssessmentResult | None = None,
) -> list[dict[str, Any]]:
    """
    Transparent, weighted Python career recommendation engine.

    Weighting breakdown (total = 100 points):
    - 45% Assessment domain & aptitude alignment (from submitted assessment or default neutral 50%)
    - 30% Student skill relevance overlap against career core & supporting skills
    - 15% Stated interest category alignment from student profile
    - 10% Subject & qualification preference alignment

    Disclaimer: Generates guidance from submitted data, not guaranteed predictions.
    """
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user_id).first()
    interests = set(profile.interests or []) if profile else set()

    if assessment_result is None:
        assessment_result = (
            db.query(AssessmentResult)
            .filter(AssessmentResult.user_id == user_id)
            .order_by(AssessmentResult.created_at.desc())
            .first()
        )

    domain_scores: dict[str, float] = (
        assessment_result.domain_scores if assessment_result and assessment_result.domain_scores else {}
    )
    max_domain_raw = max(domain_scores.values()) if domain_scores else 1.0
    if max_domain_raw <= 0:
        max_domain_raw = 1.0

    # Student's current skills mapped by skill_id -> proficiency (1..5)
    student_skills = (
        db.query(StudentSkill, Skill)
        .join(Skill, Skill.id == StudentSkill.skill_id)
        .filter(StudentSkill.user_id == user_id)
        .all()
    )
    student_skill_map = {str(sk.id): (ss.proficiency_level, sk.name) for ss, sk in student_skills}

    careers = db.query(Career).all()
    scored_results: list[dict[str, Any]] = []

    for career in careers:
        trait_profile = career.trait_profile or {career.category: 1.0}

        # 1. Assessment domain alignment (0..45)
        if domain_scores:
            weighted_sum = 0.0
            weight_total = 0.0
            for domain_name, weight in trait_profile.items():
                raw = float(domain_scores.get(domain_name, 0.0))
                normalized = min(raw / max_domain_raw, 1.0)
                weighted_sum += normalized * float(weight)
                weight_total += float(weight)
            domain_ratio = (weighted_sum / weight_total) if weight_total > 0 else 0.0
        else:
            domain_ratio = 0.45  # baseline prior when assessment not yet taken
        assessment_component = round(domain_ratio * 45.0, 2)

        # 2. Skill relevance overlap (0..30)
        career_skills = (
            db.query(CareerSkill, Skill)
            .join(Skill, Skill.id == CareerSkill.skill_id)
            .filter(CareerSkill.career_id == career.id)
            .all()
        )
        total_skill_weight = sum(cs.importance_weight for cs, _ in career_skills) or 1.0
        matched_weight = 0.0
        matching_strengths: list[str] = []
        missing_skills: list[str] = []

        for cs, sk in career_skills:
            sid = str(sk.id)
            if sid in student_skill_map:
                prof, sname = student_skill_map[sid]
                factor = min(prof / 4.0, 1.0)
                matched_weight += cs.importance_weight * factor
                matching_strengths.append(sname)
            else:
                missing_skills.append(sk.name)

        skill_ratio = min(matched_weight / total_skill_weight, 1.0)
        skill_component = round(skill_ratio * 30.0, 2)

        # 3. Interest alignment (0..15)
        if career.category in interests:
            interest_component = 15.0
            if career.category not in matching_strengths:
                matching_strengths.append(f"Interest: {career.category}")
        elif any(dom in interests for dom in trait_profile.keys()):
            interest_component = 9.0
        else:
            interest_component = 4.0

        # 4. Education / degree relevance (0..10)
        dept_text = f"{profile.degree or ''} {profile.department or ''}".lower() if profile else ""
        edu_component = 6.0
        if any(kw in dept_text for kw in ["computer", "software", "it", "ai", "data", "cyber"]):
            if career.category in (
                "Software Development",
                "Data Science",
                "Artificial Intelligence",
                "Cybersecurity",
                "Cloud Computing",
            ):
                edu_component = 10.0
        elif any(kw in dept_text for kw in ["electronics", "ece", "electrical"]):
            if career.category in ("Electronics and Hardware", "Software Development"):
                edu_component = 10.0
        elif any(kw in dept_text for kw in ["business", "bba", "mba", "commerce", "finance"]):
            if career.category in ("Business and Management", "Finance and Analytics"):
                edu_component = 10.0
        elif "design" in dept_text and career.category == "Design and Creativity":
            edu_component = 10.0

        total_score = round(
            min(assessment_component + skill_component + interest_component + edu_component, 99.0),
            1,
        )

        roadmap = (
            db.query(LearningRoadmap)
            .filter(LearningRoadmap.career_id == career.id, LearningRoadmap.is_template.is_(True))
            .first()
        )

        scored_results.append(
            {
                "career": career,
                "suitability_score": total_score,
                "matching_strengths": matching_strengths[:6],
                "missing_skills": missing_skills[:6],
                "score_breakdown": {
                    "assessment_alignment_45": assessment_component,
                    "skill_relevance_30": skill_component,
                    "interest_match_15": interest_component,
                    "education_fit_10": edu_component,
                },
                "roadmap_id": str(roadmap.id) if roadmap else None,
            }
        )

    scored_results.sort(key=lambda x: x["suitability_score"], reverse=True)

    # Replace previous stored recommendations for this user
    db.query(CareerRecommendation).filter(CareerRecommendation.user_id == user_id).delete()
    db.flush()

    saved_payload = []
    for idx, item in enumerate(scored_results, start=1):
        c = item["career"]
        rec = CareerRecommendation(
            user_id=user_id,
            career_id=c.id,
            assessment_result_id=assessment_result.id if assessment_result else None,
            suitability_score=item["suitability_score"],
            matching_strengths=item["matching_strengths"],
            missing_skills=item["missing_skills"],
            score_breakdown=item["score_breakdown"],
            rank_order=idx,
        )
        db.add(rec)
        saved_payload.append(
            {
                "id": str(rec.id),
                "career_id": str(c.id),
                "career_title": c.title,
                "category": c.category,
                "suitability_score": item["suitability_score"],
                "matching_strengths": item["matching_strengths"],
                "missing_skills": item["missing_skills"],
                "required_education": c.required_qualifications,
                "recommended_learning_path": f"/roadmaps?careerId={c.id}",
                "roadmap_id": item["roadmap_id"],
                "score_breakdown": item["score_breakdown"],
                "rank_order": idx,
            }
        )

    db.commit()
    return saved_payload
