"""SQLAlchemy 2.0 Declarative Base."""

from sqlalchemy.orm import DeclarativeBase


class Base(DeclarativeBase):
    """Shared base class for all SthalSync SQLAlchemy ORM models."""
