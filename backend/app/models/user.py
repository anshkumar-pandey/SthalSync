"""User, role, invite code, and employee onboarding verification models."""

import uuid
from datetime import datetime, timezone
from typing import Optional

from sqlalchemy import Boolean, DateTime, Enum as SAEnum, ForeignKey, Index, String, Text, text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base
from app.models.enums import EmployeeVerificationStatus, UserRole


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    """Application user mapped by Firebase UID. Passwords are NEVER stored here."""

    __tablename__ = "users"
    __table_args__ = (
        Index(
            "uq_users_phone_number_not_null",
            "phone_number",
            unique=True,
            postgresql_where=text("phone_number IS NOT NULL"),
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    firebase_uid: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    email: Mapped[Optional[str]] = mapped_column(String(255), unique=True, nullable=True, index=True)
    email_verified: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    email_verified_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    full_name: Mapped[str] = mapped_column(String(120), nullable=False)
    phone_number: Mapped[Optional[str]] = mapped_column(String(24), nullable=True)
    phone_verified: Mapped[bool] = mapped_column(
        Boolean, nullable=False, default=False, server_default=text("false")
    )
    phone_verified_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    role: Mapped[UserRole] = mapped_column(
        SAEnum(UserRole, name="user_role_enum"),
        nullable=False,
        default=UserRole.DRIVER,
    )
    employee_verification_status: Mapped[EmployeeVerificationStatus] = mapped_column(
        SAEnum(EmployeeVerificationStatus, name="employee_verification_status_enum"),
        nullable=False,
        default=EmployeeVerificationStatus.NOT_APPLICABLE,
    )
    is_active: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow, onupdate=_utcnow
    )


class EmployeeInviteCode(Base):
    """Single-use hashed invite codes issued by administrators for government employees."""

    __tablename__ = "employee_invite_codes"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    code_hash: Mapped[str] = mapped_column(String(128), unique=True, nullable=False, index=True)
    department_name: Mapped[str] = mapped_column(String(160), nullable=False)
    assigned_ward: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    target_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    issued_by_admin_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="RESTRICT"), nullable=False
    )
    used_by_user_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    used_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow
    )


class EmployeeOnboardingVerification(Base):
    """Manual identity verification record for government employees awaiting admin review."""

    __tablename__ = "employee_onboarding_verifications"

    id: Mapped[uuid.UUID] = mapped_column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    employee_code: Mapped[str] = mapped_column(String(64), nullable=False)
    department_name: Mapped[str] = mapped_column(String(160), nullable=False)
    designation: Mapped[Optional[str]] = mapped_column(String(120), nullable=True)
    id_document_object_key: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    # Optional private reference only; facial recognition is explicitly out of scope.
    verification_photo_object_key: Mapped[Optional[str]] = mapped_column(String(512), nullable=True)
    consent_recorded_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    status: Mapped[EmployeeVerificationStatus] = mapped_column(
        SAEnum(EmployeeVerificationStatus, name="employee_verification_status_enum"),
        nullable=False,
        default=EmployeeVerificationStatus.PENDING_APPROVAL,
    )
    reviewed_by_admin_id: Mapped[Optional[uuid.UUID]] = mapped_column(
        UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
    review_notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    reviewed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=_utcnow
    )
