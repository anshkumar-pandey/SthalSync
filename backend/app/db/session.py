"""SQLAlchemy engine and session management for Supabase PostgreSQL + PostGIS."""

from typing import Generator, Optional

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.core.errors import AppError

_engine: Optional[Engine] = None
_SessionLocal: Optional[sessionmaker[Session]] = None


def get_engine() -> Optional[Engine]:
    """Lazily initialize the SQLAlchemy engine only when DATABASE_URL is genuinely configured."""
    global _engine, _SessionLocal
    if _engine is not None:
        return _engine

    settings = get_settings()
    if not settings.is_database_configured:
        return None

    _engine = create_engine(
        settings.database_url,
        pool_pre_ping=True,
        pool_size=5,
        max_overflow=5,
    )
    _SessionLocal = sessionmaker(
        bind=_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )
    return _engine


def get_db() -> Generator[Session, None, None]:
    """Provide a transactional SQLAlchemy session or raise 503 if Supabase is unconfigured."""
    engine = get_engine()
    if engine is None or _SessionLocal is None:
        raise AppError(
            status_code=503,
            code="DATABASE_NOT_CONFIGURED",
            message=(
                "Supabase PostgreSQL database is not configured yet. Complete manual Supabase "
                "setup and populate DATABASE_URL in backend/.env before accessing persisted data."
            ),
        )

    db = _SessionLocal()
    try:
        yield db
    finally:
        db.close()
