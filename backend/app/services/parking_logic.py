"""Pure domain logic and authorization policies for SthalSync Nagpur parking invariants."""

from datetime import datetime, timedelta, timezone
from typing import Optional

from app.core.constants import (
    NAGPUR_MAX_LAT,
    NAGPUR_MAX_LNG,
    NAGPUR_MIN_LAT,
    NAGPUR_MIN_LNG,
)
from app.core.errors import AppError
from app.models.enums import LegalVerificationStatus, ParkingStatus, UserRole

ALLOWED_OBSERVATION_SOURCES_BY_ROLE: dict[UserRole, set[str]] = {
    UserRole.DRIVER: set(),
    UserRole.GOV_EMPLOYEE: {"GOV_WARDEN"},
    UserRole.ADMIN: {"ADMIN_MANUAL", "AUTHORIZED_SENSOR"},
}


def is_observation_stale(
    observed_at: Optional[datetime],
    expires_at: Optional[datetime],
    now: Optional[datetime] = None,
) -> bool:
    """Determine whether an availability observation is missing or expired."""
    if observed_at is None or expires_at is None:
        return True
    reference_now = now or datetime.now(timezone.utc)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if reference_now.tzinfo is None:
        reference_now = reference_now.replace(tzinfo=timezone.utc)
    return expires_at <= reference_now


def resolve_effective_parking_status(
    recorded_status: Optional[ParkingStatus],
    observed_at: Optional[datetime],
    expires_at: Optional[datetime],
    *,
    legal_verification_status: Optional[LegalVerificationStatus] = None,
    now: Optional[datetime] = None,
) -> ParkingStatus:
    """
    Centralized read-time status-resolution policy.

    Precedence Rules (strictly ordered):
    1. Authoritative legal no-parking (`RESTRICTED_NO_PARKING`) or operational
       `NOT_ALLOWED` always resolves to `NOT_ALLOWED`.
    2. Authoritative temporary claim (`TEMPORARILY_CLAIMED` legal or operational)
       always resolves to `TEMPORARILY_CLAIMED`.
    3. Missing or expired telemetry (`expires_at <= now`) ALWAYS resolves to
       `UNKNOWN`, never `AVAILABLE`.
    4. Unverified locations (`UNVERIFIED`) cannot present confirmed `AVAILABLE`
       status and resolve to `UNKNOWN` when recorded status is `AVAILABLE`.
    5. Otherwise, fresh permitted telemetry resolves to `recorded_status`.
    """
    if (
        legal_verification_status == LegalVerificationStatus.RESTRICTED_NO_PARKING
        or recorded_status == ParkingStatus.NOT_ALLOWED
    ):
        return ParkingStatus.NOT_ALLOWED

    if (
        legal_verification_status == LegalVerificationStatus.TEMPORARILY_CLAIMED
        or recorded_status == ParkingStatus.TEMPORARILY_CLAIMED
    ):
        return ParkingStatus.TEMPORARILY_CLAIMED

    if recorded_status is None or is_observation_stale(observed_at, expires_at, now=now):
        return ParkingStatus.UNKNOWN

    if (
        legal_verification_status == LegalVerificationStatus.UNVERIFIED
        and recorded_status == ParkingStatus.AVAILABLE
    ):
        return ParkingStatus.UNKNOWN

    return recorded_status


def validate_observation_transition(
    *,
    target_current_status: ParkingStatus,
    location_legal_status: LegalVerificationStatus,
    incoming_status: ParkingStatus,
) -> None:
    """
    Prevent ordinary availability observations from silently overwriting
    authoritative legal restrictions or temporary claims.
    """
    if (
        location_legal_status == LegalVerificationStatus.RESTRICTED_NO_PARKING
        and incoming_status != ParkingStatus.NOT_ALLOWED
    ):
        raise AppError(
            status_code=409,
            code="LEGAL_RESTRICTION_PROTECTED",
            message=(
                "Locations marked RESTRICTED_NO_PARKING cannot become AVAILABLE or "
                "reopened via ordinary availability observations."
            ),
        )

    if (
        location_legal_status == LegalVerificationStatus.TEMPORARILY_CLAIMED
        and incoming_status != ParkingStatus.TEMPORARILY_CLAIMED
    ):
        raise AppError(
            status_code=409,
            code="TEMPORARY_CLAIM_PROTECTED",
            message=(
                "Locations under a legal TEMPORARILY_CLAIMED order cannot be overwritten "
                "by ordinary availability observations."
            ),
        )

    if (
        target_current_status == ParkingStatus.NOT_ALLOWED
        and incoming_status != ParkingStatus.NOT_ALLOWED
    ):
        raise AppError(
            status_code=409,
            code="NOT_ALLOWED_PROTECTED",
            message="NOT_ALLOWED status is authoritative and cannot be overwritten by observations.",
        )

    if (
        target_current_status == ParkingStatus.TEMPORARILY_CLAIMED
        and incoming_status != ParkingStatus.TEMPORARILY_CLAIMED
    ):
        raise AppError(
            status_code=409,
            code="TEMPORARILY_CLAIMED_PROTECTED",
            message="TEMPORARILY_CLAIMED status cannot be overwritten by ordinary observations.",
        )


def authorize_observation_source(role: UserRole, source_type: str) -> None:
    """Ensure only authorized roles can claim each observation source_type."""
    allowed_sources = ALLOWED_OBSERVATION_SOURCES_BY_ROLE.get(role, set())
    if source_type not in allowed_sources:
        raise AppError(
            status_code=403,
            code="UNAUTHORIZED_OBSERVATION_SOURCE",
            message=(
                f"Role '{role.value}' is not authorized to submit observations with "
                f"source_type '{source_type}'."
            ),
        )


def validate_slot_count_for_target(
    available_slots_count: Optional[int],
    observed_status: ParkingStatus,
    *,
    total_slots: Optional[int] = None,
) -> None:
    """Validate optional available_slots_count against space or facility capacity."""
    if available_slots_count is None:
        return
    if available_slots_count < 0:
        raise AppError(
            status_code=400,
            code="INVALID_AVAILABLE_SLOTS",
            message="available_slots_count cannot be negative.",
        )
    if total_slots is not None and available_slots_count > total_slots:
        raise AppError(
            status_code=400,
            code="INVALID_AVAILABLE_SLOTS",
            message=(
                f"available_slots_count ({available_slots_count}) exceeds total capacity "
                f"({total_slots})."
            ),
        )
    if observed_status == ParkingStatus.OCCUPIED and available_slots_count > 0:
        raise AppError(
            status_code=400,
            code="INVALID_AVAILABLE_SLOTS",
            message="available_slots_count must be 0 when observed_status is OCCUPIED.",
        )


def compute_expiry(
    observed_at: Optional[datetime] = None, ttl_seconds: int = 900
) -> tuple[datetime, datetime]:
    base = observed_at or datetime.now(timezone.utc)
    if base.tzinfo is None:
        base = base.replace(tzinfo=timezone.utc)
    return base, base + timedelta(seconds=ttl_seconds)


def can_citizen_report_set_available() -> bool:
    """Citizen reports cannot independently verify or promote a zone to AVAILABLE."""
    return False


def is_within_nagpur_bounds(latitude: float, longitude: float) -> bool:
    return (
        NAGPUR_MIN_LAT <= latitude <= NAGPUR_MAX_LAT
        and NAGPUR_MIN_LNG <= longitude <= NAGPUR_MAX_LNG
    )
