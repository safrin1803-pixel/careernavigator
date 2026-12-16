import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from sqlalchemy.pool import NullPool

from app.core.config import settings


def _build_engine():
    url = settings.normalized_database_url
    kwargs = {"pool_pre_ping": True}
    # For serverless / Neon / Supabase transaction pooling compatibility
    if (
        os.environ.get("VERCEL")
        or "-pooler" in url
        or "pooler.supabase.com" in url
        or settings.ENVIRONMENT == "test"
    ):
        kwargs["poolclass"] = NullPool
    else:
        kwargs["pool_size"] = 5
        kwargs["max_overflow"] = 10
    return create_engine(url, **kwargs)


engine = _build_engine()
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    pass


def get_db():
    """Yield a SQLAlchemy database session."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
