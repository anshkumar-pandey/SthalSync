"""Add saved_locations table for persistent driver parking bookmarks.

Revision ID: 20261219_0002
Revises: 20261219_0001
Create Date: 2026-12-19 15:35:00+05:30
"""

from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "20261219_0002"
down_revision: Union[str, None] = "20261219_0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.create_table(
        "saved_locations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "location_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("parking_locations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.UniqueConstraint(
            "user_id",
            "location_id",
            name="uq_saved_locations_user_location",
        ),
    )
    op.create_index("ix_saved_locations_user_id", "saved_locations", ["user_id"])
    op.create_index("ix_saved_locations_location_id", "saved_locations", ["location_id"])


def downgrade() -> None:
    op.drop_index("ix_saved_locations_location_id", table_name="saved_locations")
    op.drop_index("ix_saved_locations_user_id", table_name="saved_locations")
    op.drop_table("saved_locations")
