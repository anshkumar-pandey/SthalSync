"""Tests for Alembic migration 20261223_0003 legacy phone-number safety checks."""

import importlib.util
from pathlib import Path

import pytest
import sqlalchemy as sa

_MIGRATION_PATH = (
    Path(__file__).resolve().parents[1]
    / "alembic"
    / "versions"
    / "20261223_0003_user_verification_columns.py"
)
_SPEC = importlib.util.spec_from_file_location("mig_20261223_0003", _MIGRATION_PATH)
assert _SPEC is not None and _SPEC.loader is not None
_MIGRATION = importlib.util.module_from_spec(_SPEC)
_SPEC.loader.exec_module(_MIGRATION)


def _sqlite_users_conn(rows: list[str | None]) -> sa.Connection:
    engine = sa.create_engine("sqlite:///:memory:")
    conn = engine.connect()
    conn.execute(
        sa.text(
            "CREATE TABLE users (id TEXT PRIMARY KEY, email TEXT, phone_number TEXT)"
        )
    )
    for idx, phone in enumerate(rows):
        conn.execute(
            sa.text("INSERT INTO users (id, email, phone_number) VALUES (:id, :email, :phone)"),
            {"id": f"u-{idx}", "email": f"u{idx}@nagpur.in", "phone": phone},
        )
    return conn


def test_migration_0003_allows_multiple_null_and_unique_legacy_phones():
    conn = _sqlite_users_conn([None, None, "+919823000001", "+919823000002"])
    try:
        _MIGRATION.validate_legacy_phone_numbers_before_unique_index(conn)
    finally:
        conn.close()


def test_migration_0003_rejects_empty_string_phone_without_mutating_data():
    conn = _sqlite_users_conn([None, "", "+919823000001"])
    try:
        with pytest.raises(RuntimeError, match="empty phone_number strings"):
            _MIGRATION.validate_legacy_phone_numbers_before_unique_index(conn)
        remaining = conn.execute(
            sa.text("SELECT COUNT(*) FROM users WHERE phone_number = ''")
        ).scalar_one()
        assert remaining == 1
    finally:
        conn.close()


def test_migration_0003_rejects_duplicate_legacy_phones_without_deleting():
    conn = _sqlite_users_conn(["+919823000001", "+919823000001", None])
    try:
        with pytest.raises(RuntimeError, match="duplicate non-NULL phone_number"):
            _MIGRATION.validate_legacy_phone_numbers_before_unique_index(conn)
        remaining = conn.execute(
            sa.text("SELECT COUNT(*) FROM users WHERE phone_number = '+919823000001'")
        ).scalar_one()
        assert remaining == 2
    finally:
        conn.close()
