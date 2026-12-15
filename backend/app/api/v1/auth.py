from datetime import datetime, timedelta, timezone
import secrets
import uuid

import jwt
from fastapi import APIRouter, Depends, HTTPException, Request, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.models import (
    ActivityLog,
    EducationDetail,
    Notification,
    PasswordResetToken,
    StudentProfile,
    User,
)
from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    UserSummary,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
def register_student(request: Request, payload: RegisterRequest, db: Session = Depends(get_db)):
    """Register a new student account, profile, and initial education record."""
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role="student",
        is_active=True,
        last_login_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.flush()

    completion = 35
    if payload.phone:
        completion += 5
    if payload.college_name:
        completion += 10

    profile = StudentProfile(
        user_id=user.id,
        phone=payload.phone.strip() if payload.phone else None,
        college_name=payload.college_name.strip() if payload.college_name else None,
        degree=payload.degree.strip(),
        department=payload.department.strip(),
        graduation_year=payload.graduation_year,
        profile_completion=completion,
    )
    db.add(profile)

    if payload.college_name:
        db.add(
            EducationDetail(
                user_id=user.id,
                degree=payload.degree.strip(),
                department=payload.department.strip(),
                institution=payload.college_name.strip(),
                graduation_year=payload.graduation_year,
            )
        )

    db.add(
        Notification(
            user_id=user.id,
            title="Welcome to CareerNavigator",
            message="Complete your Smart Career Assessment to unlock personalized career guidance and roadmaps.",
            notification_type="info",
            link="/assessment",
        )
    )
    db.add(
        ActivityLog(
            user_id=user.id,
            action="account_registered",
            entity_type="user",
            entity_id=str(user.id),
            details="Student registered an account.",
        )
    )
    db.commit()
    db.refresh(user)

    access_token = create_access_token(str(user.id), user.role)
    refresh_token = create_refresh_token(str(user.id), user.role)
    return AuthResponse(access_token=access_token, refresh_token=refresh_token, user=user)


@router.post("/login", response_model=AuthResponse)
@limiter.limit("15/minute")
def login(request: Request, payload: LoginRequest, db: Session = Depends(get_db)):
    """Authenticate student or administrator credentials and issue JWT tokens."""
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Please contact an administrator.",
        )

    if payload.expected_role and user.role != payload.expected_role:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=f"This portal requires a {payload.expected_role} account.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    db.add(
        ActivityLog(
            user_id=user.id,
            action="user_logged_in",
            entity_type="user",
            entity_id=str(user.id),
            details=f"Signed in with role {user.role}.",
        )
    )
    db.commit()
    db.refresh(user)

    access_token = create_access_token(str(user.id), user.role)
    refresh_token = create_refresh_token(str(user.id), user.role)
    return AuthResponse(access_token=access_token, refresh_token=refresh_token, user=user)


@router.get("/me", response_model=UserSummary)
def get_me(current_user: User = Depends(get_current_user)):
    """Return the authenticated user's identity."""
    return current_user


@router.post("/refresh", response_model=AuthResponse)
def refresh_tokens(payload: RefreshRequest, db: Session = Depends(get_db)):
    """Exchange a valid refresh token for a fresh access/refresh token pair."""
    try:
        decoded = decode_token(payload.refresh_token)
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    if decoded.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid refresh token type.",
        )

    try:
        user_id = uuid.UUID(decoded.get("sub"))
    except (ValueError, TypeError):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid subject.")

    user = db.query(User).filter(User.id == user_id, User.is_active.is_(True)).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User not found.")

    return AuthResponse(
        access_token=create_access_token(str(user.id), user.role),
        refresh_token=create_refresh_token(str(user.id), user.role),
        user=user,
    )


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    """Record user logout event."""
    db.add(
        ActivityLog(
            user_id=current_user.id,
            action="user_logged_out",
            entity_type="user",
            entity_id=str(current_user.id),
            details="User signed out.",
        )
    )
    db.commit()
    return {"message": "Logged out successfully."}


@router.post("/forgot-password")
@limiter.limit("5/minute")
def forgot_password(request: Request, payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    """Generate a time-limited password reset token."""
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email, User.is_active.is_(True)).first()

    response_data = {
        "message": "If an account exists for that email, a password reset token has been generated."
    }
    if user:
        raw_token = secrets.token_urlsafe(32)
        reset_record = PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=30),
        )
        db.add(reset_record)
        db.commit()
        if settings.ENVIRONMENT in ("development", "test"):
            response_data["dev_reset_token"] = raw_token
            response_data["note"] = "Returned only in non-production environments when SMTP is not configured."
    return response_data


@router.post("/reset-password")
@limiter.limit("5/minute")
def reset_password(request: Request, payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    """Reset password using a valid unused reset token."""
    hashed = hash_token(payload.token)
    now = datetime.now(timezone.utc)
    record = (
        db.query(PasswordResetToken)
        .filter(
            PasswordResetToken.token_hash == hashed,
            PasswordResetToken.used_at.is_(None),
            PasswordResetToken.expires_at > now,
        )
        .first()
    )
    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reset token is invalid or has expired.",
        )

    user = db.query(User).filter(User.id == record.user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")

    user.password_hash = hash_password(payload.new_password)
    record.used_at = now
    db.add(
        ActivityLog(
            user_id=user.id,
            action="password_reset",
            entity_type="user",
            entity_id=str(user.id),
            details="Password updated via reset token.",
        )
    )
    db.commit()
    return {"message": "Password has been reset successfully. You may now sign in."}
