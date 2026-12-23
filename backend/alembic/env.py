"""Alembic environment configured for Supabase PostgreSQL + PostGIS."""

from logging.config import fileConfig

from alembic import context
from geoalchemy2 import alembic_helpers
from sqlalchemy import create_engine, pool

from app.core.config import get_settings
from app.db.base import Base
from app.db.session import build_sqlalchemy_database_url, get_database_connect_args
import app.models  # noqa: F401 - register all ORM models on Base.metadata

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def include_object(object_, name, type_, reflected, compare_to):
    """Ignore PostGIS system tables (spatial_ref_sys, tiger schema) during autogenerate."""
    if type_ == "table" and name in {"spatial_ref_sys"}:
        return False
    return alembic_helpers.include_object(object_, name, type_, reflected, compare_to)


def _get_database_url() -> str:
    settings = get_settings()
    if not settings.is_database_configured:
        raise RuntimeError(
            "Supabase DATABASE_URL is not configured in backend/.env. "
            "Complete manual Supabase & PostGIS setup before running Alembic migrations."
        )
    return settings.database_url


def run_migrations_offline() -> None:
    sa_url = build_sqlalchemy_database_url(_get_database_url())
    context.configure(
        url=sa_url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        include_object=include_object,
        process_revision_directives=alembic_helpers.writer,
        render_item=alembic_helpers.render_item,
    )

    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    sa_url = build_sqlalchemy_database_url(_get_database_url())
    connectable = create_engine(
        sa_url,
        poolclass=pool.NullPool,
        connect_args=get_database_connect_args(sa_url),
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            include_object=include_object,
            process_revision_directives=alembic_helpers.writer,
            render_item=alembic_helpers.render_item,
        )

        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
