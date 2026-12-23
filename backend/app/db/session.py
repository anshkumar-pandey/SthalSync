"""SQLAlchemy engine and session management for Supabase PostgreSQL + PostGIS."""

import logging
from typing import Any, Dict, Generator, Optional, Tuple
from urllib.parse import parse_qsl, unquote

from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine, URL, make_url
from sqlalchemy.exc import ArgumentError, SQLAlchemyError
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings
from app.core.errors import AppError

logger = logging.getLogger("sthalsync.db")

_engine: Optional[Engine] = None
_SessionLocal: Optional[sessionmaker[Session]] = None
_LOCAL_DB_HOSTS = {"", "localhost", "127.0.0.1", "::1"}
_POSTGRES_DRIVER_ALIASES = {"postgres", "postgresql", "postgresql+psycopg2", "postgresql+psycopg"}


def _clean_env_value(raw_value: str) -> str:
    cleaned = raw_value.strip()
    if len(cleaned) >= 2 and cleaned[0] == cleaned[-1] and cleaned[0] in {"'", '"'}:
        cleaned = cleaned[1:-1].strip()
    return cleaned


def _parse_url_with_fallback(cleaned: str) -> URL:
    """
    Parse a PostgreSQL connection URL, supporting both URL-encoded passwords
    and recovery when special characters like '@' or '#' were pasted unescaped.
    """
    try:
        parsed = make_url(cleaned)
        if not parsed.host or "@" not in parsed.host:
            return parsed
    except (ArgumentError, ValueError):
        parsed = None

    if "://" not in cleaned:
        raise ValueError("Database URL must include a scheme such as postgresql+psycopg://")

    scheme, rest = cleaned.split("://", 1)
    if "@" not in rest:
        if parsed is not None:
            return parsed
        raise ValueError("Database URL is missing credential/host '@' separator")

    userinfo, host_and_suffix = rest.rsplit("@", 1)
    if ":" in userinfo:
        raw_user, raw_password = userinfo.split(":", 1)
    else:
        raw_user, raw_password = userinfo, None

    if "?" in host_and_suffix:
        host_and_path, raw_query = host_and_suffix.split("?", 1)
        query_params = dict(parse_qsl(raw_query, keep_blank_values=True))
    else:
        host_and_path = host_and_suffix
        query_params = {}

    if "/" in host_and_path:
        hostport, database = host_and_path.split("/", 1)
    else:
        hostport, database = host_and_path, None

    host = hostport
    port: Optional[int] = None
    if hostport.startswith("["):
        closing_bracket = hostport.find("]")
        if closing_bracket == -1:
            raise ValueError("Malformed IPv6 host in database URL")
        host = hostport[1:closing_bracket]
        remainder = hostport[closing_bracket + 1 :]
        if remainder.startswith(":"):
            port = int(remainder[1:])
    elif ":" in hostport:
        host, port_str = hostport.rsplit(":", 1)
        if port_str:
            port = int(port_str)

    return URL.create(
        drivername=scheme,
        username=unquote(raw_user) if raw_user else None,
        password=unquote(raw_password) if raw_password is not None else None,
        host=host or None,
        port=port,
        database=unquote(database) if database else None,
        query=query_params or None,
    )


def build_sqlalchemy_database_url(raw_url: str) -> URL:
    """
    Normalize DATABASE_URL for SQLAlchemy + psycopg (v3) and hosted Supabase Session Pooler.

    - Converts postgres://, postgresql://, and postgresql+psycopg2:// to postgresql+psycopg://
    - Preserves URL-encoded special characters in passwords
    - Enforces sslmode=require for non-local PostgreSQL hosts when not explicitly specified
    """
    cleaned = _clean_env_value(raw_url)
    sa_url = _parse_url_with_fallback(cleaned)

    if sa_url.drivername in _POSTGRES_DRIVER_ALIASES:
        sa_url = sa_url.set(drivername="postgresql+psycopg")

    host = (sa_url.host or "").strip().lower()
    if (
        sa_url.drivername.startswith("postgresql")
        and host not in _LOCAL_DB_HOSTS
        and "sslmode" not in sa_url.query
    ):
        sa_url = sa_url.update_query_dict({"sslmode": "require"})

    return sa_url


def sanitize_database_url(raw_url: str) -> str:
    """Return a credential-free representation of DATABASE_URL safe for application logs."""
    try:
        sa_url = build_sqlalchemy_database_url(raw_url)
    except Exception:
        return "<invalid-database-url>"
    sslmode = sa_url.query.get("sslmode")
    ssl_suffix = f"?sslmode={sslmode}" if sslmode else ""
    port_suffix = f":{sa_url.port}" if sa_url.port else ""
    return f"{sa_url.drivername}://[redacted]@{sa_url.host or ''}{port_suffix}/{sa_url.database or ''}{ssl_suffix}"


def get_database_connect_args(sa_url: URL, *, connect_timeout: int = 10) -> Dict[str, Any]:
    """Build driver-appropriate connection options for psycopg / Supabase poolers."""
    if not sa_url.drivername.startswith("postgresql+psycopg"):
        return {}

    connect_args: Dict[str, Any] = {"connect_timeout": connect_timeout}
    # Supabase Transaction Pooler (port 6543) uses PgBouncer transaction pooling,
    # which does not preserve psycopg3 server-side prepared statements across checkouts.
    if sa_url.port == 6543:
        connect_args["prepare_threshold"] = None
    return connect_args


def get_engine() -> Optional[Engine]:
    """Lazily initialize the SQLAlchemy engine only when DATABASE_URL is genuinely configured."""
    global _engine, _SessionLocal
    if _engine is not None:
        return _engine

    settings = get_settings()
    if not settings.is_database_configured:
        return None

    try:
        sa_url = build_sqlalchemy_database_url(settings.database_url)
        connect_args = get_database_connect_args(sa_url)
        engine = create_engine(
            sa_url,
            pool_pre_ping=True,
            pool_recycle=300,
            pool_size=5,
            max_overflow=5,
            connect_args=connect_args,
        )
    except (ArgumentError, ValueError, ModuleNotFoundError, ImportError, SQLAlchemyError) as exc:
        logger.error(
            "Failed to initialize SQLAlchemy database engine (%s) for %s",
            type(exc).__name__,
            sanitize_database_url(settings.database_url),
        )
        raise AppError(
            status_code=503,
            code="DATABASE_CONFIGURATION_ERROR",
            message=(
                "Database connection configuration is invalid. Verify Supabase Session Pooler "
                "host, port, database name, sslmode=require, and URL-encoded credentials."
            ),
        ) from exc

    logger.info(
        "Initialized SQLAlchemy engine for %s",
        sanitize_database_url(settings.database_url),
    )
    _engine = engine
    _SessionLocal = sessionmaker(
        bind=_engine,
        autoflush=False,
        autocommit=False,
        expire_on_commit=False,
    )
    return _engine


def check_database_connectivity() -> Tuple[bool, Optional[str]]:
    """Run a lightweight SELECT 1 readiness probe without exposing database credentials."""
    try:
        engine = get_engine()
    except AppError as exc:
        return False, exc.code

    if engine is None:
        return False, "DATABASE_NOT_CONFIGURED"

    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, None
    except SQLAlchemyError as exc:
        orig = getattr(exc, "orig", None)
        sqlstate = getattr(orig, "sqlstate", None) or getattr(orig, "pgcode", None)
        logger.warning(
            "Database readiness check failed (%s, sqlstate=%s)",
            type(exc).__name__,
            sqlstate,
        )
        return False, "DATABASE_UNAVAILABLE"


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
