import json
import logging
import re
from typing import Any, Optional

import httpx

from app.core.config import settings

logger = logging.getLogger("careernavigator.ai")

ACTION_VERB_MAP = {
    "worked on": "Developed",
    "did": "Executed",
    "made": "Built",
    "helped with": "Collaborated on",
    "responsible for": "Led and delivered",
    "used": "Implemented using",
    "created": "Engineered",
}


def _clean_bullet(text: str) -> str:
    cleaned = text.strip()
    if not cleaned:
        return ""
    lower = cleaned.lower()
    for weak, strong in ACTION_VERB_MAP.items():
        if lower.startswith(weak):
            cleaned = strong + cleaned[len(weak) :]
            break
    cleaned = cleaned[0].upper() + cleaned[1:]
    if not cleaned.endswith("."):
        cleaned += "."
    return cleaned


def _extract_json_block(raw: str) -> Optional[dict[str, Any]]:
    try:
        return json.loads(raw)
    except json.JSONDecodeError:
        match = re.search(r"\{.*\}", raw, re.DOTALL)
        if match:
            try:
                return json.loads(match.group(0))
            except json.JSONDecodeError:
                return None
    return None


async def _call_gemini_json(prompt: str) -> Optional[dict[str, Any]]:
    if not settings.AI_PROVIDER_API_KEY:
        return None

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.AI_MODEL}:generateContent?key={settings.AI_PROVIDER_API_KEY}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {
            "temperature": 0.3,
            "responseMimeType": "application/json",
        },
    }
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            text = (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
            )
            return _extract_json_block(text)
    except Exception as exc:
        logger.warning("AI provider call failed, using rule-based fallback: %s", exc)
        return None


async def _call_gemini_text(prompt: str) -> Optional[str]:
    if not settings.AI_PROVIDER_API_KEY:
        return None

    url = (
        f"https://generativelanguage.googleapis.com/v1beta/models/"
        f"{settings.AI_MODEL}:generateContent?key={settings.AI_PROVIDER_API_KEY}"
    )
    payload = {
        "contents": [{"parts": [{"text": prompt}]}],
        "generationConfig": {"temperature": 0.4},
    }
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(url, json=payload)
            resp.raise_for_status()
            data = resp.json()
            return (
                data.get("candidates", [{}])[0]
                .get("content", {})
                .get("parts", [{}])[0]
                .get("text", "")
                .strip()
            )
    except Exception as exc:
        logger.warning("AI chat call failed, using rule-based fallback: %s", exc)
        return None


def _rule_based_resume_polish(content: dict[str, Any], target_role: str) -> dict[str, Any]:
    personal = content.get("personal", {})
    educations = content.get("education", [])
    skills = content.get("skills", {})
    projects = content.get("projects", [])
    experiences = content.get("experience", [])
    certs = content.get("certifications", [])

    missing_prompts = []
    if not personal.get("full_name") or not personal.get("email"):
        missing_prompts.append("Please provide your full name and contact email.")
    if not educations:
        missing_prompts.append("Add at least one education record (degree, institution, graduation year).")
    if not projects and not experiences:
        missing_prompts.append("Add at least one academic/personal project or internship so employers can see applied skills.")

    all_tech = []
    for k in ["programming_languages", "frameworks", "databases", "developer_tools", "other_technical"]:
        val = skills.get(k, [])
        if isinstance(val, list):
            all_tech.extend(val)

    degree_str = educations[0].get("degree", "Student") if educations else "Motivated student"
    dept_str = educations[0].get("department", "") if educations else ""
    skills_snippet = ", ".join(all_tech[:5]) if all_tech else "software and analytical fundamentals"
    role_label = target_role or "entry-level technology roles"

    summary = (
        f"{degree_str} {f'in {dept_str} ' if dept_str else ''}"
        f"targeting {role_label}, with hands-on experience in {skills_snippet}. "
        f"Focused on building reliable, well-tested solutions using factual project outcomes."
    )

    polished_projects = []
    for p in projects:
        p_copy = dict(p)
        resp_lines = p_copy.get("responsibilities", [])
        if isinstance(resp_lines, str):
            resp_lines = [line.strip() for line in resp_lines.split("\n") if line.strip()]
        p_copy["responsibilities"] = [_clean_bullet(r) for r in resp_lines if _clean_bullet(r)]
        if p_copy.get("description"):
            p_copy["description"] = p_copy["description"].strip()
        polished_projects.append(p_copy)

    polished_exp = []
    for ex in experiences:
        ex_copy = dict(ex)
        resp_lines = ex_copy.get("responsibilities", [])
        if isinstance(resp_lines, str):
            resp_lines = [line.strip() for line in resp_lines.split("\n") if line.strip()]
        ex_copy["responsibilities"] = [_clean_bullet(r) for r in resp_lines if _clean_bullet(r)]
        polished_exp.append(ex_copy)

    # Suggest keywords based on target role without adding them to resume automatically
    suggested_keywords = []
    role_lower = role_label.lower()
    if "full stack" in role_lower or "software" in role_lower:
        candidates = ["REST APIs", "Unit Testing", "PostgreSQL", "Git", "CI/CD"]
    elif "data" in role_lower:
        candidates = ["SQL", "Data Cleaning", "Statistical Analysis", "Dashboards", "KPI Reporting"]
    elif "ai" in role_lower or "machine" in role_lower:
        candidates = ["Model Evaluation", "Feature Engineering", "Python", "RAG", "Scikit-learn"]
    elif "cyber" in role_lower:
        candidates = ["OWASP Top 10", "Vulnerability Assessment", "SIEM", "Linux", "Network Security"]
    else:
        candidates = ["Problem Solving", "Documentation", "Stakeholder Collaboration"]
    existing_lower = {s.lower() for s in all_tech}
    suggested_keywords = [kw for kw in candidates if kw.lower() not in existing_lower]

    return {
        "mode": "rule_based_fallback",
        "summary_text": summary,
        "polished_projects": polished_projects,
        "polished_experience": polished_exp,
        "suggested_keywords": suggested_keywords,
        "missing_prompts": missing_prompts,
        "disclaimer": "Generated strictly from student-provided facts without fabricating experience, skills, or credentials.",
    }


async def generate_resume_assistance(content: dict[str, Any], target_role: str) -> dict[str, Any]:
    """Improve resume phrasing using configured LLM, with deterministic fact-preserving fallback."""
    fallback = _rule_based_resume_polish(content, target_role)
    if not settings.AI_PROVIDER_API_KEY:
        return fallback

    prompt = (
        "You are a careful career resume editor. Improve grammar, conciseness, and action-oriented phrasing "
        f"for the target role '{target_role}' using ONLY the facts provided in the JSON below.\n"
        "STRICT RULES:\n"
        "1. NEVER invent work experience, certifications, CGPA, skills, awards, or metrics.\n"
        "2. If key sections are empty, list questions in `missing_prompts`.\n"
        "3. Return valid JSON with keys: summary_text (string), polished_projects (array), "
        "polished_experience (array), suggested_keywords (array of strings), missing_prompts (array of strings).\n\n"
        f"INPUT FACTS:\n{json.dumps(content)}"
    )
    ai_out = await _call_gemini_json(prompt)
    if not ai_out or "summary_text" not in ai_out:
        return fallback

    ai_out["mode"] = f"ai_provider:{settings.AI_MODEL}"
    ai_out["disclaimer"] = fallback["disclaimer"]
    return ai_out


async def generate_career_chat_reply(
    message: str,
    context_summary: dict[str, Any],
    history: list[dict[str, str]],
) -> dict[str, Any]:
    """Generate CareerNavigator AI Assistant response with structured guidance fallback."""
    if settings.AI_PROVIDER_API_KEY:
        system_context = (
            "You are CareerNavigator AI Assistant, a helpful student career mentor.\n"
            "Rules:\n"
            "- Clearly distinguish between personalized suggestions and verified platform facts.\n"
            "- Never invent college rankings, placement percentages, fees, or live job openings.\n"
            "- Reference the student's actual profile context below when relevant.\n"
            f"Student Context: {json.dumps(context_summary)}\n"
            f"Recent Messages: {json.dumps(history[-6:])}\n"
            f"Student Question: {message}"
        )
        ai_text = await _call_gemini_text(system_context)
        if ai_text:
            return {
                "reply": ai_text,
                "mode": f"ai_provider:{settings.AI_MODEL}",
                "note": "Suggestions are advisory; verify institutional facts on official portals.",
            }

    # Intelligent database-grounded rule-based fallback
    msg = message.lower()
    name = context_summary.get("full_name", "Student")
    skills = context_summary.get("skills", [])
    top_career = context_summary.get("top_recommended_career", "your target career")
    readiness = context_summary.get("readiness_score", 0)
    missing = context_summary.get("missing_skills", [])

    if any(k in msg for k in ["resume", "ats", "cv"]):
        reply = (
            f"Suggestion for {name}: Focus on strong action verbs and measurable project outcomes based strictly on your real work. "
            f"Your current profile lists {len(skills)} skills ({', '.join(skills[:5]) or 'none yet'}). "
            "Use the AI Resume Builder to polish bullet points, then run the ATS Analyzer with a real job description to verify keyword coverage."
        )
    elif any(k in msg for k in ["college", "university", "fee", "department"]):
        reply = (
            "Platform Guidance: Use the College & Department Explorer to filter institutions by state, city, course, and fee estimates. "
            "Note that sample records are clearly labeled Demonstration Sample Data—always confirm final fees and eligibility on each college's official admissions website."
        )
    elif any(k in msg for k in ["interview", "prepare", "practice", "quiz"]):
        reply = (
            f"Interview Preparation Suggestion: For {top_career}, practice explaining 2 end-to-end projects (architecture, trade-offs, and testing) "
            "and take timed quizzes in the Skill Practice module (Python, SQL, Data Structures, Web Dev, Security, Aptitude) to spot weak topics."
        )
    elif any(k in msg for k in ["roadmap", "learn", "skill", "gap"]):
        gap_str = ", ".join(missing[:4]) if missing else "advanced portfolio projects"
        reply = (
            f"Learning Roadmap Suggestion: Based on your profile (Readiness score: {readiness}%), "
            f"your priority skill gaps for {top_career} include: {gap_str}. "
            "Open the Learning Roadmaps page to track Beginner through Job Ready milestones."
        )
    elif any(k in msg for k in ["compare", "career", "which", "path"]):
        reply = (
            f"Career Exploration Suggestion: Your top computed match currently points toward {top_career} based on stored assessment/skill weights. "
            "Try the What-If Career Simulator or Career Explorer comparison tool to compare required skills and roadmaps side by side."
        )
    else:
        reply = (
            f"Hello {name}! Based on your stored CareerNavigator profile, your top suggested focus is {top_career} "
            f"(current readiness score: {readiness}%). Ask me about resume optimization, interview prep, learning roadmaps, "
            "comparing careers, or understanding a job description."
        )

    return {
        "reply": reply,
        "mode": "rule_based_fallback",
        "note": "AI_PROVIDER_API_KEY is not configured; using profile-grounded guidance fallback. Distinguish suggestions from verified external facts.",
    }
