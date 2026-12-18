"""Initial SthalSync Phase 8A schema (Nagpur + PostGIS + RBAC + Audit).

Revision ID: 20261219_0001
Revises:
Create Date: 2026-12-19 00:45:00+05:30

NOTE: Do not apply until Supabase PostgreSQL and PostGIS are manually configured.
"""

from typing import Sequence, Union

from alembic import op
import geoalchemy2
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

revision: str = "20261219_0001"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")

    user_role_enum = postgresql.ENUM("DRIVER", "GOV_EMPLOYEE", "ADMIN", name="user_role_enum", create_type=False)
    emp_status_enum = postgresql.ENUM(
        "NOT_APPLICABLE",
        "PENDING_APPROVAL",
        "VERIFIED",
        "REJECTED",
        name="employee_verification_status_enum",
        create_type=False,
    )
    parking_status_enum = postgresql.ENUM(
        "AVAILABLE",
        "OCCUPIED",
        "UNKNOWN",
        "NOT_ALLOWED",
        "TEMPORARILY_CLAIMED",
        name="parking_status_enum",
        create_type=False,
    )
    parking_category_enum = postgresql.ENUM(
        "ON_STREET_CURB",
        "OFF_STREET_LOT",
        "MULTI_LEVEL",
        "METRO_PARK_AND_RIDE",
        "EV_HUB",
        name="parking_category_enum",
        create_type=False,
    )
    legal_status_enum = postgresql.ENUM(
        "UNVERIFIED",
        "VERIFIED_LEGAL",
        "RESTRICTED_NO_PARKING",
        "TEMPORARILY_CLAIMED",
        name="legal_verification_status_enum",
        create_type=False,
    )
    vehicle_type_enum = postgresql.ENUM(
        "TWO_WHEELER", "FOUR_WHEELER", "EV", name="vehicle_type_enum", create_type=False
    )
    report_status_enum = postgresql.ENUM(
        "PENDING", "UNDER_REVIEW", "VERIFIED", "REJECTED", "RESOLVED",
        name="report_status_enum",
        create_type=False,
    )
    permit_status_enum = postgresql.ENUM(
        "PENDING", "APPROVED", "EXPIRING_SOON", "EXPIRED", "REJECTED", "REVOKED",
        name="permit_status_enum",
        create_type=False,
    )
    audit_action_enum = postgresql.ENUM(
        "USER_REGISTERED",
        "EMPLOYEE_INVITE_CREATED",
        "EMPLOYEE_VERIFICATION_DECIDED",
        "ZONE_CREATED",
        "ZONE_UPDATED",
        "ZONE_VERIFICATION_UPDATED",
        "OBSERVATION_RECORDED",
        "OBSERVATIONS_EXPIRED",
        "REPORT_REVIEWED",
        "PERMIT_DECIDED",
        name="audit_action_enum",
        create_type=False,
    )

    for enum_obj in (
        user_role_enum,
        emp_status_enum,
        parking_status_enum,
        parking_category_enum,
        legal_status_enum,
        vehicle_type_enum,
        report_status_enum,
        permit_status_enum,
        audit_action_enum,
    ):
        enum_obj.create(op.get_bind(), checkfirst=True)

    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("firebase_uid", sa.String(128), nullable=False, unique=True),
        sa.Column("email", sa.String(255), nullable=True, unique=True),
        sa.Column("full_name", sa.String(120), nullable=False),
        sa.Column("phone_number", sa.String(24), nullable=True),
        sa.Column("role", user_role_enum, nullable=False, server_default="DRIVER"),
        sa.Column(
            "employee_verification_status",
            emp_status_enum,
            nullable=False,
            server_default="NOT_APPLICABLE",
        ),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )
    op.create_index("ix_users_firebase_uid", "users", ["firebase_uid"])

    op.create_table(
        "employee_invite_codes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("code_hash", sa.String(128), nullable=False, unique=True),
        sa.Column("department_name", sa.String(160), nullable=False),
        sa.Column("assigned_ward", sa.String(120), nullable=True),
        sa.Column("target_email", sa.String(255), nullable=True),
        sa.Column(
            "issued_by_admin_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column(
            "used_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("used_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "employee_onboarding_verifications",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
            unique=True,
        ),
        sa.Column("employee_code", sa.String(64), nullable=False),
        sa.Column("department_name", sa.String(160), nullable=False),
        sa.Column("designation", sa.String(120), nullable=True),
        sa.Column("id_document_object_key", sa.String(512), nullable=True),
        sa.Column("verification_photo_object_key", sa.String(512), nullable=True),
        sa.Column("consent_recorded_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("status", emp_status_enum, nullable=False, server_default="PENDING_APPROVAL"),
        sa.Column(
            "reviewed_by_admin_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("review_notes", sa.Text(), nullable=True),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "parking_locations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("slug", sa.String(80), nullable=False, unique=True),
        sa.Column("name", sa.String(160), nullable=False),
        sa.Column("city", sa.String(64), nullable=False, server_default="Nagpur"),
        sa.Column("state", sa.String(64), nullable=False, server_default="Maharashtra"),
        sa.Column("ward_or_locality", sa.String(120), nullable=False),
        sa.Column("address", sa.String(300), nullable=False),
        sa.Column("postal_code", sa.String(10), nullable=False),
        sa.Column("category", parking_category_enum, nullable=False),
        sa.Column("latitude", sa.Float(), nullable=False),
        sa.Column("longitude", sa.Float(), nullable=False),
        sa.Column(
            "coordinates",
            geoalchemy2.Geography(geometry_type="POINT", srid=4326),
            nullable=False,
        ),
        sa.Column(
            "boundary",
            geoalchemy2.Geography(geometry_type="POLYGON", srid=4326),
            nullable=True,
        ),
        sa.Column(
            "legal_verification_status",
            legal_status_enum,
            nullable=False,
            server_default="UNVERIFIED",
        ),
        sa.Column("authority_name", sa.String(160), nullable=True),
        sa.Column("authority_reference", sa.String(120), nullable=True),
        sa.Column("is_covered", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("operating_hours", sa.String(120), nullable=True),
        sa.Column("restrictions_summary", sa.Text(), nullable=True),
        sa.Column("current_status", parking_status_enum, nullable=False, server_default="UNKNOWN"),
        sa.Column("confidence_score", sa.Float(), nullable=True),
        sa.Column("last_observed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("observation_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "verified_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("verified_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
        sa.CheckConstraint("city = 'Nagpur'", name="ck_parking_location_city_nagpur"),
        sa.CheckConstraint(
            "latitude >= 20.95 AND latitude <= 21.3", name="ck_parking_location_nagpur_lat"
        ),
        sa.CheckConstraint(
            "longitude >= 78.9 AND longitude <= 79.25", name="ck_parking_location_nagpur_lng"
        ),
        sa.CheckConstraint(
            "confidence_score IS NULL OR (confidence_score >= 0.0 AND confidence_score <= 1.0)",
            name="ck_parking_location_confidence_range",
        ),
    )

    op.create_table(
        "parking_spaces",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "location_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("parking_locations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("space_code", sa.String(64), nullable=False),
        sa.Column("vehicle_type", vehicle_type_enum, nullable=False),
        sa.Column("total_slots", sa.Integer(), nullable=False, server_default="1"),
        sa.Column("available_slots", sa.Integer(), nullable=True),
        sa.Column("status", parking_status_enum, nullable=False, server_default="UNKNOWN"),
        sa.Column("confidence_score", sa.Float(), nullable=True),
        sa.Column("last_observed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("observation_expires_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "availability_observations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "location_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("parking_locations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "space_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("parking_spaces.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("observed_status", parking_status_enum, nullable=False),
        sa.Column("available_slots_count", sa.Integer(), nullable=True),
        sa.Column("confidence_score", sa.Float(), nullable=False),
        sa.Column("source_type", sa.String(64), nullable=False),
        sa.Column(
            "recorded_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("observed_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("expires_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("notes", sa.Text(), nullable=True),
    )

    op.create_table(
        "driver_reports",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "location_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("parking_locations.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "reporter_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column("category", sa.String(80), nullable=False),
        sa.Column("claimed_condition", sa.String(80), nullable=True),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("evidence_object_key", sa.String(512), nullable=True),
        sa.Column(
            "reporter_coordinates",
            geoalchemy2.Geography(geometry_type="POINT", srid=4326),
            nullable=True,
        ),
        sa.Column("status", report_status_enum, nullable=False, server_default="PENDING"),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "admin_reviews",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "report_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("driver_reports.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "reviewer_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("decision_status", report_status_enum, nullable=False),
        sa.Column("review_notes", sa.Text(), nullable=False),
        sa.Column(
            "did_trigger_separate_zone_update",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
        sa.Column("reviewed_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "permit_categories",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("code", sa.String(40), nullable=False, unique=True),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("eligibility_notes", sa.Text(), nullable=True),
        sa.Column("is_active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
    )

    op.create_table(
        "permit_records",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "category_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("permit_categories.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("vehicle_registration", sa.String(32), nullable=False),
        sa.Column("vehicle_type", vehicle_type_enum, nullable=False),
        sa.Column("nagpur_zone_label", sa.String(120), nullable=False),
        sa.Column("status", permit_status_enum, nullable=False, server_default="PENDING"),
        sa.Column("valid_from", sa.DateTime(timezone=True), nullable=True),
        sa.Column("valid_until", sa.DateTime(timezone=True), nullable=True),
        sa.Column(
            "approved_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "permit_applications",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="CASCADE"),
            nullable=False,
        ),
        sa.Column(
            "category_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("permit_categories.id", ondelete="RESTRICT"),
            nullable=False,
        ),
        sa.Column("vehicle_registration", sa.String(32), nullable=False),
        sa.Column("supporting_notes", sa.Text(), nullable=True),
        sa.Column("status", permit_status_enum, nullable=False, server_default="PENDING"),
        sa.Column(
            "reviewed_by_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("review_notes", sa.Text(), nullable=True),
        sa.Column("submitted_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), nullable=False),
    )

    op.create_table(
        "audit_logs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column(
            "actor_user_id",
            postgresql.UUID(as_uuid=True),
            sa.ForeignKey("users.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("actor_role", user_role_enum, nullable=True),
        sa.Column("action", audit_action_enum, nullable=False),
        sa.Column("target_type", sa.String(80), nullable=False),
        sa.Column("target_id", sa.String(128), nullable=False),
        sa.Column("summary", sa.Text(), nullable=False),
        sa.Column("before_state", sa.JSON(), nullable=True),
        sa.Column("after_state", sa.JSON(), nullable=True),
        sa.Column("ip_address", sa.String(64), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
    )


def downgrade() -> None:
    for table in (
        "audit_logs",
        "permit_applications",
        "permit_records",
        "permit_categories",
        "admin_reviews",
        "driver_reports",
        "availability_observations",
        "parking_spaces",
        "parking_locations",
        "employee_onboarding_verifications",
        "employee_invite_codes",
        "users",
    ):
        op.drop_table(table)
