from io import BytesIO
import re
from typing import Any

from docx import Document
from pypdf import PdfReader

COMMON_SKILL_VOCAB = [
    "python", "javascript", "typescript", "java", "c++", "c", "sql", "postgresql",
    "mongodb", "react", "node.js", "fastapi", "django", "flask", "docker", "kubernetes",
    "aws", "gcp", "azure", "git", "github", "ci/cd", "rest api", "machine learning",
    "deep learning", "pandas", "numpy", "power bi", "tableau", "excel", "figma",
    "wireframing", "design systems", "linux", "networking", "owasp", "siem",
    "cybersecurity", "data structures", "algorithms", "html", "css", "tailwind",
    "communication", "problem solving", "agile", "scrum", "statistics", "probability",
]


def extract_text_from_upload(filename: str, content_bytes: bytes) -> str:
    """Safely extract text from uploaded PDF or DOCX bytes."""
    lower = filename.lower()
    if lower.endswith(".pdf"):
        reader = PdfReader(BytesIO(content_bytes))
        pages = [page.extract_text() or "" for page in reader.pages]
        return "\n".join(pages).strip()
    if lower.endswith(".docx"):
        doc = Document(BytesIO(content_bytes))
        paragraphs = [p.text for p in doc.paragraphs if p.text.strip()]
        return "\n".join(paragraphs).strip()
    raise ValueError("Unsupported file format. Only PDF and DOCX files are permitted.")


def extract_keywords(text: str) -> list[str]:
    """Extract normalized technical & domain keywords from text."""
    lower = text.lower()
    found = []
    for kw in COMMON_SKILL_VOCAB:
        pattern = r"(?<![a-z0-9])" + re.escape(kw) + r"(?![a-z0-9])"
        if re.search(pattern, lower):
            found.append(kw.upper() if kw in ("sql", "aws", "gcp", "owasp", "siem", "c", "c++") else kw.title())

    # Also grab capitalized multi-letter tech terms if not already matched
    extra_tokens = re.findall(r"\b[A-Za-z][A-Za-z0-9+#.-]{2,20}\b", text)
    stopwords = {
        "the", "and", "for", "with", "that", "this", "from", "have", "will", "your",
        "are", "you", "our", "work", "experience", "skills", "required", "preferred",
        "degree", "years", "role", "team", "ability", "strong", "knowledge", "using",
        "build", "building", "develop", "developing", "design", "manage", "support",
    }
    freq: dict[str, int] = {}
    for tok in extra_tokens:
        tl = tok.lower()
        if tl in stopwords or len(tl) < 3:
            continue
        freq[tok] = freq.get(tok, 0) + 1

    seen_lower = {f.lower() for f in found}
    for tok, count in sorted(freq.items(), key=lambda x: x[1], reverse=True):
        if tok.lower() not in seen_lower and len(found) < 25:
            if count >= 2 or tok[0].isupper():
                found.append(tok)
                seen_lower.add(tok.lower())
    return found


def analyze_resume_ats(
    resume_text: str,
    job_description: str = "",
    target_role: str = "",
) -> dict[str, Any]:
    """
    Transparent ATS-style resume check using documented criteria:
    - Keyword & skills match (40 pts)
    - Section completeness (25 pts)
    - Contact information check (15 pts)
    - Readability & formatting hygiene (20 pts)
    """
    text_lower = resume_text.lower()
    jd_source = f"{target_role}\n{job_description}".strip()
    jd_keywords = extract_keywords(jd_source) if jd_source else extract_keywords(resume_text)

    matched_keywords = []
    missing_keywords = []
    for kw in jd_keywords:
        if kw.lower() in text_lower:
            matched_keywords.append(kw)
        else:
            missing_keywords.append(kw)

    skills_match_pct = (
        round((len(matched_keywords) / len(jd_keywords)) * 100.0, 1)
        if jd_keywords
        else 70.0
    )
    keyword_pts = round((skills_match_pct / 100.0) * 40.0, 1)

    # Section completeness
    expected_sections = {
        "Education": ["education", "university", "college", "b.tech", "b.sc", "degree"],
        "Skills": ["skills", "technologies", "programming", "tools"],
        "Projects": ["projects", "project"],
        "Experience": ["experience", "internship", "employment", "work history"],
        "Summary": ["summary", "objective", "profile"],
    }
    missing_sections = []
    present_sections = 0
    for sec_name, markers in expected_sections.items():
        if any(m in text_lower for m in markers):
            present_sections += 1
        else:
            missing_sections.append(sec_name)
    section_pts = round((present_sections / len(expected_sections)) * 25.0, 1)

    # Contact check
    has_email = bool(re.search(r"[\w.+-]+@[\w-]+\.[\w.-]+", resume_text))
    has_phone = bool(re.search(r"(\+?\d[\d\s-]{7,14}\d)", resume_text))
    has_links = any(x in text_lower for x in ["linkedin.com", "github.com", "http"])
    contact_pts = (6.0 if has_email else 0.0) + (5.0 if has_phone else 0.0) + (4.0 if has_links else 0.0)

    # Readability & formatting concerns
    word_count = len(resume_text.split())
    concerns = []
    readability_pts = 20.0
    if word_count < 120:
        concerns.append("Resume content is very brief (<120 words); expand project descriptions and technical outcomes.")
        readability_pts -= 6.0
    elif word_count > 1100:
        concerns.append("Resume exceeds 1,100 words; consider tightening to 1-2 concise pages.")
        readability_pts -= 4.0

    # Check repetition
    words = re.findall(r"\b[a-z]{4,}\b", text_lower)
    if words:
        top_word = max(set(words), key=words.count)
        if words.count(top_word) > max(15, int(len(words) * 0.08)):
            concerns.append(f"Word '{top_word}' appears frequently ({words.count(top_word)} times); vary action verbs.")
            readability_pts -= 3.0

    if not has_email:
        concerns.append("No email address detected in extracted text.")
    if not has_phone:
        concerns.append("No phone number detected in extracted text.")

    compatibility_score = round(min(keyword_pts + section_pts + contact_pts + max(readability_pts, 0.0), 100.0), 1)

    recommendations = []
    if missing_keywords:
        recommendations.append(
            f"If you genuinely possess these skills, reflect them clearly: {', '.join(missing_keywords[:6])}."
        )
    if missing_sections:
        recommendations.append(f"Consider adding clear headings for: {', '.join(missing_sections)}.")
    if not has_links:
        recommendations.append("Include your GitHub or LinkedIn URL in the header.")
    if not recommendations:
        recommendations.append("Structure and keyword coverage look solid. Keep bullet points outcome-focused.")

    return {
        "compatibility_score": compatibility_score,
        "skills_match_pct": skills_match_pct,
        "matched_keywords": matched_keywords[:20],
        "missing_keywords": missing_keywords[:15],
        "missing_sections": missing_sections,
        "formatting_concerns": concerns,
        "recommendations": recommendations,
        "scoring_criteria": {
            "keyword_match_40": keyword_pts,
            "section_completeness_25": section_pts,
            "contact_info_15": contact_pts,
            "readability_hygiene_20": max(readability_pts, 0.0),
            "word_count": word_count,
            "notice": "Transparent heuristic ATS check; does not guarantee behavior of every third-party ATS or shortlisting outcome.",
        },
    }
