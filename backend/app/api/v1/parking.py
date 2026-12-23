"""Nagpur parking discovery, detail, and authorized availability observation endpoints."""

from typing import List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.rate_limit import enforce_rate_limit
from app.core.security import get_verified_principal, require_roles
from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.enums import AuditAction, ParkingCategory, ParkingStatus, UserRole
from app.models.parking import (
    AvailabilityObservation,
    ParkingLocation,
    ParkingSpace,
    SavedLocation,
)
from app.schemas.auth import AuthenticatedPrincipal
from app.schemas.common import MessageResponse
from app.schemas.parking import (
    ObservationCreate,
    ObservationOut,
    ParkingLocationOut,
    ParkingSpaceOut,
)
from app.services.parking_logic import (
    authorize_observation_source,
    compute_expiry,
    is_observation_stale,
    resolve_effective_parking_status,
    validate_observation_transition,
    validate_slot_count_for_target,
)

router = APIRouter(prefix="/parking", tags=["parking"])


def _to_location_out(loc: ParkingLocation, spaces: List[ParkingSpace]) -> ParkingLocationOut:
    stale = is_observation_stale(loc.last_observed_at, loc.observation_expires_at)
    effective = resolve_effective_parking_status(
        loc.current_status,
        loc.last_observed_at,
        loc.observation_expires_at,
        legal_verification_status=loc.legal_verification_status,
    )
    space_items: List[ParkingSpaceOut] = []
    for space in spaces:
        space_effective = resolve_effective_parking_status(
            space.status,
            space.last_observed_at,
            space.observation_expires_at,
            legal_verification_status=loc.legal_verification_status,
        )
        exposed_slots = (
            space.available_slots
            if space_effective in (ParkingStatus.AVAILABLE, ParkingStatus.OCCUPIED)
            else None
        )
        space_items.append(
            ParkingSpaceOut(
                id=space.id,
                space_code=space.space_code,
                vehicle_type=space.vehicle_type,
                total_slots=space.total_slots,
                available_slots=exposed_slots,
                effective_status=space_effective,
                confidence_score=space.confidence_score,
                last_observed_at=space.last_observed_at,
                observation_expires_at=space.observation_expires_at,
            )
        )
    return ParkingLocationOut(
        id=loc.id,
        slug=loc.slug,
        name=loc.name,
        city=loc.city,
        state=loc.state,
        ward_or_locality=loc.ward_or_locality,
        address=loc.address,
        postal_code=loc.postal_code,
        category=loc.category,
        latitude=loc.latitude,
        longitude=loc.longitude,
        legal_verification_status=loc.legal_verification_status,
        authority_name=loc.authority_name,
        is_covered=loc.is_covered,
        operating_hours=loc.operating_hours,
        restrictions_summary=loc.restrictions_summary,
        effective_status=effective,
        confidence_score=loc.confidence_score,
        is_stale=stale,
        last_observed_at=loc.last_observed_at,
        observation_expires_at=loc.observation_expires_at,
        spaces=space_items,
    )


@router.get("/zones", response_model=List[ParkingLocationOut], summary="Discover Nagpur parking zones")
def list_parking_zones(
    locality: Optional[str] = Query(default=None, max_length=120),
    category: Optional[ParkingCategory] = Query(default=None),
    status: Optional[ParkingStatus] = Query(default=None),
    covered: Optional[bool] = Query(default=None),
    db: Session = Depends(get_db),
) -> List[ParkingLocationOut]:
    stmt = select(ParkingLocation).where(ParkingLocation.city == "Nagpur")
    if locality:
        stmt = stmt.where(ParkingLocation.ward_or_locality.ilike(f"%{locality.strip()}%"))
    if category is not None:
        stmt = stmt.where(ParkingLocation.category == category)
    if covered is not None:
        stmt = stmt.where(ParkingLocation.is_covered == covered)

    locations = list(db.scalars(stmt.order_by(ParkingLocation.name.asc())))
    location_ids = [loc.id for loc in locations]
    spaces_by_loc: dict[UUID, List[ParkingSpace]] = {loc_id: [] for loc_id in location_ids}
    if location_ids:
        spaces = list(
            db.scalars(select(ParkingSpace).where(ParkingSpace.location_id.in_(location_ids)))
        )
        for space in spaces:
            spaces_by_loc[space.location_id].append(space)

    results = [_to_location_out(loc, spaces_by_loc[loc.id]) for loc in locations]
    if status is not None:
        results = [item for item in results if item.effective_status == status]
    return results


@router.get(
    "/zones/{location_id}",
    response_model=ParkingLocationOut,
    summary="Get detailed Nagpur parking zone status and confidence",
)
def get_parking_zone_detail(
    location_id: UUID,
    db: Session = Depends(get_db),
) -> ParkingLocationOut:
    location = db.scalar(select(ParkingLocation).where(ParkingLocation.id == location_id))
    if location is None:
        raise AppError(status_code=404, code="ZONE_NOT_FOUND", message="Parking zone not found.")
    spaces = list(db.scalars(select(ParkingSpace).where(ParkingSpace.location_id == location.id)))
    return _to_location_out(location, spaces)


@router.post(
    "/zones/{location_id}/observations",
    status_code=201,
    response_model=ObservationOut,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Record an authorized availability observation with separate confidence and TTL",
)
def record_availability_observation(
    location_id: UUID,
    payload: ObservationCreate,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(
        require_roles(UserRole.GOV_EMPLOYEE, UserRole.ADMIN)
    ),
    db: Session = Depends(get_db),
) -> ObservationOut:
    authorize_observation_source(principal.role, payload.source_type)

    location = db.scalar(select(ParkingLocation).where(ParkingLocation.id == location_id))
    if location is None:
        raise AppError(status_code=404, code="ZONE_NOT_FOUND", message="Parking zone not found.")

    target_space: Optional[ParkingSpace] = None
    if payload.space_id is not None:
        target_space = db.scalar(select(ParkingSpace).where(ParkingSpace.id == payload.space_id))
        if target_space is None:
            raise AppError(
                status_code=404,
                code="SPACE_NOT_FOUND",
                message="Parking space not found.",
            )
        if target_space.location_id != location.id:
            raise AppError(
                status_code=400,
                code="SPACE_LOCATION_MISMATCH",
                message="Parking space does not belong to the specified parking location.",
            )
        validate_slot_count_for_target(
            payload.available_slots_count,
            payload.observed_status,
            total_slots=target_space.total_slots,
        )
        validate_observation_transition(
            target_current_status=target_space.status,
            location_legal_status=location.legal_verification_status,
            incoming_status=payload.observed_status,
        )
    else:
        location_spaces = list(
            db.scalars(select(ParkingSpace).where(ParkingSpace.location_id == location.id))
        )
        facility_total_slots = (
            sum(space.total_slots for space in location_spaces) if location_spaces else None
        )
        validate_slot_count_for_target(
            payload.available_slots_count,
            payload.observed_status,
            total_slots=facility_total_slots,
        )
        validate_observation_transition(
            target_current_status=location.current_status,
            location_legal_status=location.legal_verification_status,
            incoming_status=payload.observed_status,
        )

    observed_at, expires_at = compute_expiry(ttl_seconds=payload.ttl_seconds)
    effective_status = resolve_effective_parking_status(
        payload.observed_status,
        observed_at,
        expires_at,
        legal_verification_status=location.legal_verification_status,
    )

    observation = AvailabilityObservation(
        location_id=location.id,
        space_id=payload.space_id,
        observed_status=payload.observed_status,
        available_slots_count=payload.available_slots_count,
        confidence_score=payload.confidence_score,
        source_type=payload.source_type,
        recorded_by_user_id=principal.user_id,
        observed_at=observed_at,
        expires_at=expires_at,
        notes=payload.notes,
    )
    db.add(observation)

    if target_space is not None:
        target_space.status = effective_status
        target_space.confidence_score = payload.confidence_score
        target_space.last_observed_at = observed_at
        target_space.observation_expires_at = expires_at
        if payload.available_slots_count is not None:
            target_space.available_slots = payload.available_slots_count
        elif effective_status == ParkingStatus.OCCUPIED:
            target_space.available_slots = 0
        elif effective_status in (
            ParkingStatus.UNKNOWN,
            ParkingStatus.NOT_ALLOWED,
            ParkingStatus.TEMPORARILY_CLAIMED,
        ):
            target_space.available_slots = None

        audit_target_type = "parking_space"
        audit_target_id = str(target_space.id)
    else:
        location.current_status = effective_status
        location.confidence_score = payload.confidence_score
        location.last_observed_at = observed_at
        location.observation_expires_at = expires_at
        audit_target_type = "parking_location"
        audit_target_id = str(location.id)

    db.add(
        AuditLog(
            actor_user_id=principal.user_id,
            actor_role=principal.role,
            action=AuditAction.OBSERVATION_RECORDED,
            target_type=audit_target_type,
            target_id=audit_target_id,
            summary=f"Recorded {payload.observed_status.value} observation from {payload.source_type}.",
            after_state={
                "location_id": str(location.id),
                "space_id": str(target_space.id) if target_space else None,
                "effective_status": effective_status.value,
                "confidence_score": payload.confidence_score,
                "expires_at": expires_at.isoformat(),
            },
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
    db.refresh(observation)

    stale = is_observation_stale(observation.observed_at, observation.expires_at)
    return ObservationOut(
        id=observation.id,
        location_id=observation.location_id,
        space_id=observation.space_id,
        recorded_status=observation.observed_status,
        effective_status=effective_status,
        available_slots_count=observation.available_slots_count,
        confidence_score=observation.confidence_score,
        source_type=observation.source_type,
        observed_at=observation.observed_at,
        expires_at=observation.expires_at,
        is_stale=stale,
    )


@router.get(
    "/saved",
    response_model=List[ParkingLocationOut],
    summary="List persistent Nagpur parking locations saved by current user",
)
def list_saved_parking_locations(
    principal: AuthenticatedPrincipal = Depends(get_verified_principal),
    db: Session = Depends(get_db),
) -> List[ParkingLocationOut]:
    bookmarks = list(
        db.scalars(
            select(SavedLocation)
            .where(SavedLocation.user_id == principal.user_id)
            .order_by(SavedLocation.created_at.desc())
        )
    )
    if not bookmarks:
        return []

    location_ids = [b.location_id for b in bookmarks]
    locations = list(
        db.scalars(
            select(ParkingLocation).where(
                ParkingLocation.id.in_(location_ids),
                ParkingLocation.city == "Nagpur",
            )
        )
    )
    loc_by_id = {loc.id: loc for loc in locations}
    spaces_by_loc: dict[UUID, List[ParkingSpace]] = {loc_id: [] for loc_id in loc_by_id}
    if loc_by_id:
        spaces = list(
            db.scalars(
                select(ParkingSpace).where(ParkingSpace.location_id.in_(list(loc_by_id.keys())))
            )
        )
        for space in spaces:
            spaces_by_loc[space.location_id].append(space)

    ordered_results: List[ParkingLocationOut] = []
    for bookmark in bookmarks:
        loc = loc_by_id.get(bookmark.location_id)
        if loc is not None:
            ordered_results.append(_to_location_out(loc, spaces_by_loc[loc.id]))
    return ordered_results


@router.post(
    "/saved/{location_id}",
    status_code=201,
    response_model=ParkingLocationOut,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Save a Nagpur parking location bookmark for current user",
)
def save_parking_location(
    location_id: UUID,
    principal: AuthenticatedPrincipal = Depends(get_verified_principal),
    db: Session = Depends(get_db),
) -> ParkingLocationOut:
    location = db.scalar(
        select(ParkingLocation).where(
            ParkingLocation.id == location_id,
            ParkingLocation.city == "Nagpur",
        )
    )
    if location is None:
        raise AppError(
            status_code=404,
            code="ZONE_NOT_FOUND",
            message="Nagpur parking location not found.",
        )

    existing = db.scalar(
        select(SavedLocation).where(
            SavedLocation.user_id == principal.user_id,
            SavedLocation.location_id == location.id,
        )
    )
    if existing is None:
        db.add(SavedLocation(user_id=principal.user_id, location_id=location.id))
        db.commit()

    spaces = list(db.scalars(select(ParkingSpace).where(ParkingSpace.location_id == location.id)))
    return _to_location_out(location, spaces)


@router.delete(
    "/saved/{location_id}",
    response_model=MessageResponse,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Remove a saved Nagpur parking location bookmark for current user",
)
def remove_saved_parking_location(
    location_id: UUID,
    principal: AuthenticatedPrincipal = Depends(get_verified_principal),
    db: Session = Depends(get_db),
) -> MessageResponse:
    existing = db.scalar(
        select(SavedLocation).where(
            SavedLocation.user_id == principal.user_id,
            SavedLocation.location_id == location_id,
        )
    )
    if existing is None:
        raise AppError(
            status_code=404,
            code="SAVED_LOCATION_NOT_FOUND",
            message="Saved parking location was not found for this account.",
        )

    db.delete(existing)
    db.commit()
    return MessageResponse(message="Removed location from saved Nagpur parking bookmarks.")
