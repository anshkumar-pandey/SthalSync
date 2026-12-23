"""Add email and mobile verification tracking columns and partial unique phone index on users.

Revision ID: 20261223_0003
Revises: 20261219_0002
Create Date: 2026-12-23 16:30:00+05:30
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

revision: str = "20261223_0003"
down_revision: Union[str, None] = "20261219_0002"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def validate_legacy_phone_numbers_before_unique_index(conn: sa.Connection) -> None:
    """
    Fail loudly with actionable remediation instructions if legacy rows contain empty or
    duplicate non-NULL phone_number values before enforcing uq_users_phone_number_not_null.
    Never silently deletes or overwrites user phone numbers during migration.
    """
    empty_count = conn.execute(
        sa.text(
            "SELECT COUNT(*) FROM users WHERE phone_number IS NOT NULL AND trim(phone_number) = ''"
        )
    ).scalar_one()
    if empty_count > 0:
        raise RuntimeError(
            f"Migration 20261223_0003 aborted: found {empty_count} user row(s) with empty "
            "phone_number strings (''). Convert blank strings to NULL manually before migrating:\n"
            "  UPDATE users SET phone_number = NULL WHERE phone_number IS NOT NULL AND btrim(phone_number) = '';"
        )

    duplicate_rows = conn.execute(
        sa.text(
            "SELECT phone_number, COUNT(*) AS cnt "
            "FROM users "
            "WHERE phone_number IS NOT NULL "
            "GROUP BY phone_number "
            "HAVING COUNT(*) > 1"
        )
    ).fetchall()
    if duplicate_rows:
        raise RuntimeError(
            f"Migration 20261223_0003 aborted: found {len(duplicate_rows)} duplicate non-NULL "
            "phone_number value(s) in users. Inspect and resolve duplicate phone numbers manually "
            "before creating uq_users_phone_number_not_null:\n"
            "  SELECT id, email, role, phone_number FROM users WHERE phone_number IN ("
            "SELECT phone_number FROM users WHERE phone_number IS NOT NULL GROUP BY phone_number HAVING COUNT(*) > 1);"
        )


def upgrade() -> None:
    conn = op.get_bind()
    validate_legacy_phone_numbers_before_unique_index(conn)

    op.add_column(
        "users",
        sa.Column(
            "email_verified",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "users",
        sa.Column("email_verified_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.add_column(
        "users",
        sa.Column(
            "phone_verified",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )
    op.add_column(
        "users",
        sa.Column("phone_verified_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index(
        "uq_users_phone_number_not_null",
        "users",
        ["phone_number"],
        unique=True,
        postgresql_where=sa.text("phone_number IS NOT NULL"),
    )


def downgrade() -> None:
    op.drop_index(
        "uq_users_phone_number_not_null",
        table_name="users",
    )
    op.drop_column("users", "phone_verified_at")
    op.drop_column("users", "phone_verified")
    op.drop_column("users", "email_verified_at")
    op.drop_column("users", "email_verified")
