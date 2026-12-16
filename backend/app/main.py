from contextlib import asynccontextmanager
import logging
import os
import threading

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from sqlalchemy import text

from app.core.config import settings
from app.core.database import Base, SessionLocal, engine
from app.core.rate_limit import limiter
from app.services.seed_service import seed_database
from app.api.v1 import (
    admin,
    assessments,
    assistant,
    ats,
    auth,
    careers,
    colleges,
    job_matches,
    jobs,
    portfolios,
    practice,
    public,
    resumes,
    roadmaps,
    students,
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s | %(levelname)s | %(name)s | %(message)s",
)
logger = logging.getLogger("careernavigator")


_db_init_lock = threading.Lock()
_db_initialized = False


def ensure_db_initialized() -> None:
    """Ensure tables exist and initial catalog/demo records are seeded once."""
    global _db_initialized
    if _db_initialized or settings.ENVIRONMENT == "test":
        return
    with _db_init_lock:
        if _db_initialized:
            return
        os.makedirs(settings.effective_upload_dir, exist_ok=True)
        try:
            with engine.connect() as conn:
                exists = conn.execute(text("SELECT to_regclass('public.users')")).scalar()
                if exists:
                    has_users = conn.execute(text("SELECT 1 FROM users LIMIT 1")).first()
                    if has_users:
                        _db_initialized = True
                        return
                # Serialize concurrent serverless cold-start schema/seed initialization
                conn.execute(text("SELECT pg_advisory_lock(984512)"))
                conn.commit()
                try:
                    Base.metadata.create_all(bind=engine)
                    db = SessionLocal()
                    try:
                        seed_database(db)
                        _db_initialized = True
                        logger.info("Database schema verified and seeded successfully.")
                    finally:
                        db.close()
                finally:
                    conn.execute(text("SELECT pg_advisory_unlock(984512)"))
                    conn.commit()
        except Exception as exc:
            logger.error("Startup seed error: %s", exc)


@asynccontextmanager
async def lifespan(app: FastAPI):
    os.makedirs(settings.effective_upload_dir, exist_ok=True)
    ensure_db_initialized()
    yield


app = FastAPI(
    title=settings.PROJECT_NAME,
    version="1.0.0",
    description="CareerNavigator – AI-Powered Student Career Development & Employability Platform API",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url="/openapi.json",
)

app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "Accept"],
)


@app.middleware("http")
async def init_db_on_cold_start(request: Request, call_next):
    if not _db_initialized:
        ensure_db_initialized()
    return await call_next(request)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(
        status_code=500,
        content={"detail": "An unexpected internal server error occurred."},
    )


@app.get("/")
def root():
    return {
        "name": settings.PROJECT_NAME,
        "version": "1.0.0",
        "docs": "/docs",
        "health": f"{settings.API_V1_PREFIX}/health",
    }


app.include_router(public.router, prefix=settings.API_V1_PREFIX)
app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(students.router, prefix=settings.API_V1_PREFIX)
app.include_router(assessments.router, prefix=settings.API_V1_PREFIX)
app.include_router(careers.router, prefix=settings.API_V1_PREFIX)
app.include_router(colleges.router, prefix=settings.API_V1_PREFIX)
app.include_router(roadmaps.router, prefix=settings.API_V1_PREFIX)
app.include_router(resumes.router, prefix=settings.API_V1_PREFIX)
app.include_router(ats.router, prefix=settings.API_V1_PREFIX)
app.include_router(job_matches.router, prefix=settings.API_V1_PREFIX)
app.include_router(portfolios.router, prefix=settings.API_V1_PREFIX)
app.include_router(jobs.router, prefix=settings.API_V1_PREFIX)
app.include_router(assistant.router, prefix=settings.API_V1_PREFIX)
app.include_router(practice.router, prefix=settings.API_V1_PREFIX)
app.include_router(admin.router, prefix=settings.API_V1_PREFIX)
