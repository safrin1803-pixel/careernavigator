import re
from typing import Any, Optional
import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.deps import get_current_student
from app.core.database import get_db
from app.models import (
    ActivityLog,
    EducationDetail,
    Portfolio,
    Resume,
    Skill,
    StudentProfile,
    StudentSkill,
    User,
)

router = APIRouter(prefix="/portfolios", tags=["Portfolios"])


class PortfolioUpsertRequest(BaseModel):
    slug: str = Field(..., min_length=3, max_length=120)
    template_name: str = Field(default="Modern Developer")
    theme_color: str = Field(default="#7027C8")
    hero_title: str = Field(..., min_length=2, max_length=200)
    hero_subtitle: Optional[str] = Field(default=None, max_length=300)
    about_me: Optional[str] = None
    visibility_settings: dict[str, bool] = Field(default_factory=dict)
    content: dict[str, Any] = Field(default_factory=dict)


class PublishRequest(BaseModel):
    is_published: bool = True


def _clean_slug(raw: str) -> str:
    slug = re.sub(r"[^a-z0-9-]+", "-", raw.strip().lower()).strip("-")
    return slug or f"student-{uuid.uuid4().hex[:6]}"


def _default_portfolio_content(db: Session, user: User) -> dict[str, Any]:
    profile = db.query(StudentProfile).filter(StudentProfile.user_id == user.id).first()
    edus = db.query(EducationDetail).filter(EducationDetail.user_id == user.id).all()
    st_skills = (
        db.query(StudentSkill, Skill)
        .join(Skill, Skill.id == StudentSkill.skill_id)
        .filter(StudentSkill.user_id == user.id)
        .all()
    )
    latest_resume = (
        db.query(Resume)
        .filter(Resume.user_id == user.id)
        .order_by(Resume.updated_at.desc())
        .first()
    )
    r_content = latest_resume.content if latest_resume and isinstance(latest_resume.content, dict) else {}

    return {
        "skills": [sk.name for _, sk in st_skills],
        "projects": r_content.get("projects", []),
        "education": [
            {
                "degree": e.degree,
                "department": e.department,
                "institution": e.institution,
                "graduation_year": e.graduation_year,
            }
            for e in edus
        ],
        "experience": r_content.get("experience", []),
        "certifications": r_content.get("certifications", []),
        "achievements": [],
        "contact": {
            "email": user.email,
            "location": profile.location if profile else "",
            "linkedin_url": profile.linkedin_url if profile else "",
            "github_url": profile.github_url if profile else "",
        },
    }


def _serialize_portfolio(p: Portfolio) -> dict:
    return {
        "id": str(p.id),
        "slug": p.slug,
        "template_name": p.template_name,
        "theme_color": p.theme_color,
        "is_published": p.is_published,
        "hero_title": p.hero_title,
        "hero_subtitle": p.hero_subtitle,
        "about_me": p.about_me,
        "visibility_settings": p.visibility_settings,
        "content": p.content,
        "updated_at": p.updated_at.isoformat(),
    }


@router.get("/me")
def get_my_portfolio(
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    portfolio = db.query(Portfolio).filter(Portfolio.user_id == current_user.id).first()
    if portfolio:
        return {"exists": True, "portfolio": _serialize_portfolio(portfolio)}

    profile = db.query(StudentProfile).filter(StudentProfile.user_id == current_user.id).first()
    suggested_slug = _clean_slug(f"{current_user.full_name}-{str(current_user.id)[:4]}")
    return {
        "exists": False,
        "draft": {
            "slug": suggested_slug,
            "template_name": "Modern Developer",
            "theme_color": "#7027C8",
            "is_published": False,
            "hero_title": current_user.full_name,
            "hero_subtitle": (profile.headline if profile and profile.headline else "Aspiring Technology Professional"),
            "about_me": (profile.bio if profile and profile.bio else ""),
            "visibility_settings": {
                "show_email": False,
                "show_location": True,
                "show_education": True,
                "show_skills": True,
                "show_projects": True,
                "show_experience": True,
                "show_certifications": True,
                "show_contact_links": True,
            },
            "content": _default_portfolio_content(db, current_user),
        },
    }


@router.post("", status_code=status.HTTP_201_CREATED)
def create_portfolio(
    payload: PortfolioUpsertRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    existing_user_port = db.query(Portfolio).filter(Portfolio.user_id == current_user.id).first()
    if existing_user_port:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Portfolio already exists; use PUT to update.")

    slug = _clean_slug(payload.slug)
    if db.query(Portfolio).filter(Portfolio.slug == slug).first():
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This portfolio URL slug is already taken.")

    portfolio = Portfolio(
        user_id=current_user.id,
        slug=slug,
        template_name=payload.template_name,
        theme_color=payload.theme_color,
        hero_title=payload.hero_title,
        hero_subtitle=payload.hero_subtitle,
        about_me=payload.about_me,
        visibility_settings=payload.visibility_settings,
        content=payload.content,
        is_published=False,
    )
    db.add(portfolio)
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="portfolio_created",
            entity_type="portfolio",
            entity_id=str(portfolio.id),
            details=f"Created portfolio '/p/{slug}'.",
        )
    )
    db.commit()
    db.refresh(portfolio)
    return _serialize_portfolio(portfolio)


@router.put("/{portfolio_id}")
def update_portfolio(
    portfolio_id: uuid.UUID,
    payload: PortfolioUpsertRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    portfolio = (
        db.query(Portfolio)
        .filter(Portfolio.id == portfolio_id, Portfolio.user_id == current_user.id)
        .first()
    )
    if not portfolio:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio not found.")

    slug = _clean_slug(payload.slug)
    slug_owner = db.query(Portfolio).filter(Portfolio.slug == slug, Portfolio.id != portfolio.id).first()
    if slug_owner:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="This portfolio URL slug is already taken.")

    portfolio.slug = slug
    portfolio.template_name = payload.template_name
    portfolio.theme_color = payload.theme_color
    portfolio.hero_title = payload.hero_title
    portfolio.hero_subtitle = payload.hero_subtitle
    portfolio.about_me = payload.about_me
    portfolio.visibility_settings = payload.visibility_settings
    portfolio.content = payload.content
    db.commit()
    db.refresh(portfolio)
    return _serialize_portfolio(portfolio)


@router.post("/{portfolio_id}/publish")
def toggle_publish_portfolio(
    portfolio_id: uuid.UUID,
    payload: PublishRequest,
    current_user: User = Depends(get_current_student),
    db: Session = Depends(get_db),
):
    portfolio = (
        db.query(Portfolio)
        .filter(Portfolio.id == portfolio_id, Portfolio.user_id == current_user.id)
        .first()
    )
    if not portfolio:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Portfolio not found.")

    portfolio.is_published = payload.is_published
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="portfolio_published" if payload.is_published else "portfolio_unpublished",
            entity_type="portfolio",
            entity_id=str(portfolio.id),
            details=f"Portfolio '/p/{portfolio.slug}' {'published' if payload.is_published else 'unpublished'}.",
        )
    )
    db.commit()
    db.refresh(portfolio)
    return _serialize_portfolio(portfolio)


@router.get("/public/{slug}")
def get_public_portfolio(slug: str, db: Session = Depends(get_db)):
    """Serve published portfolio strictly filtered by student's public visibility settings."""
    portfolio = (
        db.query(Portfolio)
        .filter(Portfolio.slug == slug, Portfolio.is_published.is_(True))
        .first()
    )
    if not portfolio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Portfolio not found or currently private.",
        )

    vis = portfolio.visibility_settings or {}
    c = portfolio.content or {}
    raw_contact = c.get("contact", {})

    public_contact = {}
    if vis.get("show_email", False) and raw_contact.get("email"):
        public_contact["email"] = raw_contact["email"]
    if vis.get("show_location", True) and raw_contact.get("location"):
        public_contact["location"] = raw_contact["location"]
    if vis.get("show_contact_links", True):
        if raw_contact.get("linkedin_url"):
            public_contact["linkedin_url"] = raw_contact["linkedin_url"]
        if raw_contact.get("github_url"):
            public_contact["github_url"] = raw_contact["github_url"]

    return {
        "slug": portfolio.slug,
        "template_name": portfolio.template_name,
        "theme_color": portfolio.theme_color,
        "hero_title": portfolio.hero_title,
        "hero_subtitle": portfolio.hero_subtitle,
        "about_me": portfolio.about_me,
        "skills": c.get("skills", []) if vis.get("show_skills", True) else [],
        "projects": c.get("projects", []) if vis.get("show_projects", True) else [],
        "education": c.get("education", []) if vis.get("show_education", True) else [],
        "experience": c.get("experience", []) if vis.get("show_experience", True) else [],
        "certifications": c.get("certifications", []) if vis.get("show_certifications", True) else [],
        "achievements": c.get("achievements", []),
        "contact": public_contact,
    }
