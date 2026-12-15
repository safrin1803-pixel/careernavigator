from io import BytesIO
from typing import Any

from reportlab.lib import colors
from reportlab.lib.pagesizes import LETTER
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import inch
from reportlab.platypus import HRFlowable, Paragraph, SimpleDocTemplate, Spacer


def generate_resume_pdf(resume_title: str, template_name: str, summary_text: str, content: dict[str, Any]) -> bytes:
    """Render a structured, readable PDF resume matching the chosen template."""
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=LETTER,
        rightMargin=0.6 * inch,
        leftMargin=0.6 * inch,
        topMargin=0.55 * inch,
        bottomMargin=0.55 * inch,
        title=resume_title,
    )

    styles = getSampleStyleSheet()
    accent_hex = "#7027C8" if template_name in ("Modern Professional", "Fresh Graduate") else "#25213A"
    if template_name == "Technical Developer":
        accent_hex = "#452078"

    accent_color = colors.HexColor(accent_hex)
    text_color = colors.HexColor("#25213A")
    muted_color = colors.HexColor("#555266")

    name_style = ParagraphStyle(
        "CandidateName",
        parent=styles["Heading1"],
        fontSize=18,
        leading=22,
        textColor=accent_color,
        spaceAfter=2,
    )
    contact_style = ParagraphStyle(
        "ContactLine",
        parent=styles["Normal"],
        fontSize=9,
        leading=12,
        textColor=muted_color,
        spaceAfter=8,
    )
    section_header_style = ParagraphStyle(
        "SectionHeader",
        parent=styles["Heading2"],
        fontSize=11,
        leading=14,
        textColor=accent_color,
        spaceBefore=10,
        spaceAfter=4,
    )
    body_style = ParagraphStyle(
        "ResumeBody",
        parent=styles["Normal"],
        fontSize=9.5,
        leading=13,
        textColor=text_color,
        spaceAfter=3,
    )
    bold_item_style = ParagraphStyle(
        "ResumeBoldItem",
        parent=styles["Normal"],
        fontSize=10,
        leading=13,
        textColor=text_color,
        spaceBefore=3,
        spaceAfter=1,
    )

    story = []
    personal = content.get("personal", {})
    full_name = personal.get("full_name") or resume_title or "Student Resume"
    story.append(Paragraph(full_name, name_style))

    contact_parts = [
        p
        for p in [
            personal.get("email"),
            personal.get("phone"),
            personal.get("location"),
            personal.get("linkedin_url"),
            personal.get("github_url"),
            personal.get("portfolio_url"),
        ]
        if p
    ]
    if contact_parts:
        story.append(Paragraph(" &nbsp;|&nbsp; ".join(contact_parts), contact_style))

    story.append(HRFlowable(width="100%", thickness=1, color=accent_color, spaceAfter=6))

    def add_section_heading(title: str):
        story.append(Paragraph(title.upper(), section_header_style))
        story.append(HRFlowable(width="100%", thickness=0.5, color=colors.HexColor("#E6D6FF"), spaceAfter=4))

    if summary_text:
        add_section_heading("Professional Summary")
        story.append(Paragraph(summary_text, body_style))

    skills = content.get("skills", {})
    skill_groups = [
        ("Languages", skills.get("programming_languages", [])),
        ("Frameworks", skills.get("frameworks", [])),
        ("Databases", skills.get("databases", [])),
        ("Developer Tools", skills.get("developer_tools", [])),
        ("Other Technical", skills.get("other_technical", [])),
        ("Soft Skills", skills.get("soft_skills", [])),
    ]
    non_empty_skills = [(lbl, vals) for lbl, vals in skill_groups if vals]
    if non_empty_skills:
        add_section_heading("Technical & Core Skills")
        for lbl, vals in non_empty_skills:
            vals_str = ", ".join(vals) if isinstance(vals, list) else str(vals)
            story.append(Paragraph(f"<b>{lbl}:</b> {vals_str}", body_style))

    educations = content.get("education", [])
    if educations:
        add_section_heading("Education")
        for ed in educations:
            deg = ed.get("degree", "")
            dept = ed.get("department", "")
            inst = ed.get("institution", "")
            year = ed.get("graduation_year", "")
            cgpa = ed.get("cgpa_or_percentage", "")
            story.append(Paragraph(f"<b>{deg} {f'({dept})' if dept else ''}</b> — {inst}", bold_item_style))
            meta = [x for x in [f"Graduation: {year}" if year else "", f"Score: {cgpa}" if cgpa else ""] if x]
            if meta:
                story.append(Paragraph(" | ".join(meta), contact_style))
            if ed.get("relevant_coursework"):
                story.append(Paragraph(f"Coursework: {ed['relevant_coursework']}", body_style))

    experiences = content.get("experience", [])
    if experiences:
        add_section_heading("Experience")
        for ex in experiences:
            pos = ex.get("position", "")
            org = ex.get("organization", "")
            dur = ex.get("duration", "")
            story.append(Paragraph(f"<b>{pos}</b> — {org} ({dur})", bold_item_style))
            for bullet in ex.get("responsibilities", []) or []:
                story.append(Paragraph(f"&bull; {bullet}", body_style))
            if ex.get("achievements"):
                story.append(Paragraph(f"&bull; Achievement: {ex['achievements']}", body_style))

    projects = content.get("projects", [])
    if projects:
        add_section_heading("Projects")
        for proj in projects:
            pname = proj.get("name", "Project")
            tech = proj.get("technologies", [])
            tech_str = ", ".join(tech) if isinstance(tech, list) else str(tech)
            story.append(Paragraph(f"<b>{pname}</b> {f'[{tech_str}]' if tech_str else ''}", bold_item_style))
            if proj.get("description"):
                story.append(Paragraph(proj["description"], body_style))
            for bullet in proj.get("responsibilities", []) or []:
                story.append(Paragraph(f"&bull; {bullet}", body_style))
            if proj.get("achievements"):
                story.append(Paragraph(f"&bull; Outcome: {proj['achievements']}", body_style))

    certs = content.get("certifications", [])
    if certs:
        add_section_heading("Certifications & Achievements")
        for c in certs:
            title = c.get("title", "")
            issuer = c.get("issuer", "")
            date = c.get("issue_date", "")
            line = f"<b>{title}</b>" + (f" — {issuer}" if issuer else "") + (f" ({date})" if date else "")
            story.append(Paragraph(f"&bull; {line}", body_style))

    additional = content.get("additional", {})
    add_lines = []
    if additional.get("languages"):
        add_lines.append(f"<b>Languages:</b> {', '.join(additional['languages'])}")
    if additional.get("volunteer"):
        add_lines.append(f"<b>Volunteer:</b> {additional['volunteer']}")
    if additional.get("publications"):
        add_lines.append(f"<b>Publications:</b> {additional['publications']}")
    if add_lines:
        add_section_heading("Additional Information")
        for line in add_lines:
            story.append(Paragraph(line, body_style))

    story.append(Spacer(1, 0.1 * inch))
    doc.build(story)
    return buffer.getvalue()
