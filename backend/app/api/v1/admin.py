"""RBAC-protected Administrative & Operations endpoints."""

import secrets
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Request
from geoalchemy2.elements import WKTElement
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.v1.auth import hash_invite_code
from app.api.v1.parking import _to_location_out
from app.core.errors import AppError
from app.core.rate_limit import enforce_rate_limit
from app.core.security import require_roles
from app.db.session import get_db
from app.models.audit import AuditLog
from app.models.enums import (
    AuditAction,
    EmployeeVerificationStatus,
    LegalVerificationStatus,
    ParkingStatus,
    ReportStatus,
    UserRole,
)
from app.models.parking import ParkingLocation, ParkingSpace
from app.models.report import AdminReview, DriverReport
from app.models.user import EmployeeInviteCode, EmployeeOnboardingVerification, User
from app.schemas.admin_ops import (
    AdminEmployeeInviteOut,
    AdminEmployeeVerificationOut,
    AdminEmployeesDirectoryOut,
    AdminReportDetailOut,
    AdminUserVerificationOut,
    AuditLogOut,
    ParkingLocationUpdate,
    ParkingSpaceCreate,
    ParkingVerificationUpdateRequest,
)
from app.schemas.analytics import AdminAnalyticsSummary, FreshnessMetrics, ZoneUtilisationItem
from app.schemas.auth import (
    AuthenticatedPrincipal,
    EmployeeInviteCreateRequest,
    EmployeeVerificationDecisionRequest,
)
from app.schemas.common import MessageResponse
from app.schemas.parking import ParkingLocationCreate, ParkingLocationOut, ParkingSpaceOut
from app.schemas.report import AdminReportDecisionRequest, DriverReportOut
from app.services.parking_logic import is_observation_stale, resolve_effective_parking_status

router = APIRouter(prefix="/admin", tags=["admin"])


@router.post(
    "/zones",
    status_code=201,
    response_model=ParkingLocationOut,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Create an unverified Nagpur parking location (verified GOV_EMPLOYEE or ADMIN)",
)
def create_nagpur_zone(
    payload: ParkingLocationCreate,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(
        require_roles(UserRole.GOV_EMPLOYEE, UserRole.ADMIN)
    ),
    db: Session = Depends(get_db),
) -> ParkingLocationOut:
    existing = db.scalar(select(ParkingLocation).where(ParkingLocation.slug == payload.slug))
    if existing is not None:
        raise AppError(
            status_code=409,
            code="ZONE_SLUG_EXISTS",
            message="A Nagpur parking location with this slug already exists.",
        )

    location = ParkingLocation(
        slug=payload.slug,
        name=payload.name.strip(),
        city="Nagpur",
        state="Maharashtra",
        ward_or_locality=payload.ward_or_locality.strip(),
        address=payload.address.strip(),
        postal_code=payload.postal_code,
        category=payload.category,
        latitude=payload.latitude,
        longitude=payload.longitude,
        coordinates=WKTElement(f"POINT({payload.longitude} {payload.latitude})", srid=4326),
        legal_verification_status=LegalVerificationStatus.UNVERIFIED,
        authority_name=payload.authority_name.strip() if payload.authority_name else None,
        authority_reference=(
            payload.authority_reference.strip() if payload.authority_reference else None
        ),
        is_covered=payload.is_covered,
        operating_hours=payload.operating_hours,
        restrictions_summary=payload.restrictions_summary,
        current_status=ParkingStatus.UNKNOWN,
        confidence_score=None,
    )
    db.add(location)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=principal.user_id,
            actor_role=principal.role,
            action=AuditAction.ZONE_CREATED,
            target_type="parking_location",
            target_id=str(location.id),
            summary=f"Created Nagpur parking zone '{location.name}' in UNVERIFIED/UNKNOWN state.",
            after_state={"slug": location.slug, "ward": location.ward_or_locality},
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
    db.refresh(location)

    return ParkingLocationOut(
        id=location.id,
        slug=location.slug,
        name=location.name,
        city=location.city,
        state=location.state,
        ward_or_locality=location.ward_or_locality,
        address=location.address,
        postal_code=location.postal_code,
        category=location.category,
        latitude=location.latitude,
        longitude=location.longitude,
        legal_verification_status=location.legal_verification_status,
        authority_name=location.authority_name,
        is_covered=location.is_covered,
        operating_hours=location.operating_hours,
        restrictions_summary=location.restrictions_summary,
        effective_status=ParkingStatus.UNKNOWN,
        confidence_score=None,
        is_stale=True,
        last_observed_at=None,
        observation_expires_at=None,
        spaces=[],
    )


@router.post(
    "/reports/{report_id}/decision",
    response_model=DriverReportOut,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Review a driver report without auto-mutating parking availability",
)
def decide_driver_report(
    report_id: UUID,
    payload: AdminReportDecisionRequest,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(
        require_roles(UserRole.GOV_EMPLOYEE, UserRole.ADMIN)
    ),
    db: Session = Depends(get_db),
) -> DriverReportOut:
    report = db.scalar(select(DriverReport).where(DriverReport.id == report_id))
    if report is None:
        raise AppError(status_code=404, code="REPORT_NOT_FOUND", message="Driver report not found.")

    previous_status = report.status.value
    report.status = payload.decision_status

    review = AdminReview(
        report_id=report.id,
        reviewer_user_id=principal.user_id,
        decision_status=payload.decision_status,
        review_notes=payload.review_notes.strip(),
        did_trigger_separate_zone_update=False,
    )
    db.add(review)

    db.add(
        AuditLog(
            actor_user_id=principal.user_id,
            actor_role=principal.role,
            action=AuditAction.REPORT_REVIEWED,
            target_type="driver_report",
            target_id=str(report.id),
            summary=f"Report transitioned {previous_status} -> {payload.decision_status.value}.",
            before_state={"status": previous_status},
            after_state={"status": payload.decision_status.value},
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
    db.refresh(report)

    return DriverReportOut(
        id=report.id,
        location_id=report.location_id,
        reporter_user_id=report.reporter_user_id,
        category=report.category,
        claimed_condition=report.claimed_condition,
        description=report.description,
        status=report.status,
        auto_modified_availability=False,
        created_at=report.created_at,
        updated_at=report.updated_at,
    )


@router.post(
    "/employees/invites",
    status_code=201,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Issue a single-use government employee invite code (ADMIN only)",
)
def issue_employee_invite(
    payload: EmployeeInviteCreateRequest,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> Dict[str, str]:
    raw_code = f"STHAL-NAG-{secrets.token_urlsafe(12)}"
    expires_at = datetime.now(timezone.utc) + timedelta(hours=payload.expires_in_hours)

    invite = EmployeeInviteCode(
        code_hash=hash_invite_code(raw_code),
        department_name=payload.department_name.strip(),
        assigned_ward=payload.assigned_ward.strip() if payload.assigned_ward else None,
        target_email=str(payload.target_email) if payload.target_email else None,
        issued_by_admin_id=principal.user_id,
        expires_at=expires_at,
    )
    db.add(invite)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=principal.user_id,
            actor_role=principal.role,
            action=AuditAction.EMPLOYEE_INVITE_CREATED,
            target_type="employee_invite_code",
            target_id=str(invite.id),
            summary=f"Issued single-use employee invite for {invite.department_name}.",
            after_state={"expires_at": expires_at.isoformat()},
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()

    return {
        "invite_id": str(invite.id),
        "invite_code": raw_code,
        "expires_at": expires_at.isoformat(),
    }


@router.post(
    "/employees/{user_id}/decision",
    response_model=MessageResponse,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Approve or reject a pending government employee identity verification (ADMIN only)",
)
def decide_employee_verification(
    user_id: UUID,
    payload: EmployeeVerificationDecisionRequest,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> MessageResponse:
    if payload.decision not in (
        EmployeeVerificationStatus.VERIFIED,
        EmployeeVerificationStatus.REJECTED,
    ):
        raise AppError(
            status_code=400,
            code="INVALID_VERIFICATION_DECISION",
            message="Decision must be VERIFIED or REJECTED.",
        )

    target_user = db.scalar(select(User).where(User.id == user_id))
    verification = db.scalar(
        select(EmployeeOnboardingVerification).where(
            EmployeeOnboardingVerification.user_id == user_id
        )
    )
    if target_user is None or verification is None:
        raise AppError(
            status_code=404,
            code="EMPLOYEE_VERIFICATION_NOT_FOUND",
            message="Employee verification record not found.",
        )
    if target_user.id == principal.user_id:
        raise AppError(
            status_code=403,
            code="SELF_APPROVAL_FORBIDDEN",
            message="Employees and administrators cannot approve their own onboarding verification.",
        )

    previous = verification.status.value
    now = datetime.now(timezone.utc)
    verification.status = payload.decision
    verification.reviewed_by_admin_id = principal.user_id
    verification.review_notes = payload.review_notes.strip()
    verification.reviewed_at = now
    target_user.employee_verification_status = payload.decision

    db.add(
        AuditLog(
            actor_user_id=principal.user_id,
            actor_role=principal.role,
            action=AuditAction.EMPLOYEE_VERIFICATION_DECIDED,
            target_type="user",
            target_id=str(target_user.id),
            summary=f"Employee verification transitioned {previous} -> {payload.decision.value}.",
            before_state={"status": previous},
            after_state={"status": payload.decision.value},
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
    return MessageResponse(
        message=f"Government employee verification updated to {payload.decision.value}."
    )


@router.get(
    "/analytics/summary",
    response_model=AdminAnalyticsSummary,
    summary="Aggregate Nagpur parking freshness and operational summary",
)
def read_admin_analytics_summary(
    principal: AuthenticatedPrincipal = Depends(
        require_roles(UserRole.GOV_EMPLOYEE, UserRole.ADMIN)
    ),
    db: Session = Depends(get_db),
) -> AdminAnalyticsSummary:
    locations = list(db.scalars(select(ParkingLocation).where(ParkingLocation.city == "Nagpur")))
    open_reports_count = int(
        db.scalar(
            select(func.count(DriverReport.id)).where(
                DriverReport.status.in_([ReportStatus.PENDING, ReportStatus.UNDER_REVIEW])
            )
        )
        or 0
    )

    fresh_zones = 0
    stale_or_unknown = 0
    verified_legal = 0
    items: List[ZoneUtilisationItem] = []

    for loc in locations:
        if loc.legal_verification_status == LegalVerificationStatus.VERIFIED_LEGAL:
            verified_legal += 1
        stale = is_observation_stale(loc.last_observed_at, loc.observation_expires_at)
        effective = resolve_effective_parking_status(
            loc.current_status,
            loc.last_observed_at,
            loc.observation_expires_at,
            legal_verification_status=loc.legal_verification_status,
        )
        if stale or effective == ParkingStatus.UNKNOWN:
            stale_or_unknown += 1
        else:
            fresh_zones += 1
        utilisation = 100.0 if effective == ParkingStatus.OCCUPIED else 0.0
        items.append(
            ZoneUtilisationItem(
                location_id=str(loc.id),
                name=loc.name,
                ward_or_locality=loc.ward_or_locality,
                effective_status=effective,
                utilisation_percent=utilisation,
                confidence_score=loc.confidence_score,
            )
        )

    return AdminAnalyticsSummary(
        city="Nagpur",
        total_locations=len(locations),
        verified_legal_locations=verified_legal,
        open_reports_count=open_reports_count,
        freshness=FreshnessMetrics(
            total_zones=len(locations),
            fresh_zones=fresh_zones,
            stale_or_unknown_zones=stale_or_unknown,
        ),
        zone_utilisation=items,
    )


@router.patch(
    "/zones/{location_id}",
    response_model=ParkingLocationOut,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Update permitted Nagpur zone metadata (excludes legal verification & operational status)",
)
def update_nagpur_zone_metadata(
    location_id: UUID,
    payload: ParkingLocationUpdate,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(
        require_roles(UserRole.GOV_EMPLOYEE, UserRole.ADMIN)
    ),
    db: Session = Depends(get_db),
) -> ParkingLocationOut:
    location = db.scalar(select(ParkingLocation).where(ParkingLocation.id == location_id))
    if location is None:
        raise AppError(status_code=404, code="ZONE_NOT_FOUND", message="Parking zone not found.")

    before_state = {
        "name": location.name,
        "ward_or_locality": location.ward_or_locality,
        "address": location.address,
        "operating_hours": location.operating_hours,
        "is_covered": location.is_covered,
    }

    if payload.name is not None:
        location.name = payload.name.strip()
    if payload.ward_or_locality is not None:
        location.ward_or_locality = payload.ward_or_locality.strip()
    if payload.address is not None:
        location.address = payload.address.strip()
    if payload.postal_code is not None:
        location.postal_code = payload.postal_code
    if payload.category is not None:
        location.category = payload.category
    if payload.is_covered is not None:
        location.is_covered = payload.is_covered
    if payload.operating_hours is not None:
        location.operating_hours = payload.operating_hours.strip() or None
    if payload.restrictions_summary is not None:
        location.restrictions_summary = payload.restrictions_summary.strip() or None
    if payload.authority_name is not None:
        location.authority_name = payload.authority_name.strip() or None
    if payload.authority_reference is not None:
        location.authority_reference = payload.authority_reference.strip() or None

    db.add(
        AuditLog(
            actor_user_id=principal.user_id,
            actor_role=principal.role,
            action=AuditAction.ZONE_UPDATED,
            target_type="parking_location",
            target_id=str(location.id),
            summary=f"Updated metadata for Nagpur parking location '{location.name}'.",
            before_state=before_state,
            after_state={
                "name": location.name,
                "ward_or_locality": location.ward_or_locality,
                "address": location.address,
                "operating_hours": location.operating_hours,
                "is_covered": location.is_covered,
            },
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
    db.refresh(location)
    spaces = list(db.scalars(select(ParkingSpace).where(ParkingSpace.location_id == location.id)))
    return _to_location_out(location, spaces)


@router.patch(
    "/zones/{location_id}/verification",
    response_model=ParkingLocationOut,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Set legal verification status for a Nagpur zone (ADMIN only)",
)
def update_zone_legal_verification(
    location_id: UUID,
    payload: ParkingVerificationUpdateRequest,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> ParkingLocationOut:
    location = db.scalar(select(ParkingLocation).where(ParkingLocation.id == location_id))
    if location is None:
        raise AppError(status_code=404, code="ZONE_NOT_FOUND", message="Parking zone not found.")

    before_state = {
        "legal_verification_status": location.legal_verification_status.value,
        "current_status": location.current_status.value,
    }

    now = datetime.now(timezone.utc)
    location.legal_verification_status = payload.legal_verification_status
    location.verified_by_user_id = principal.user_id
    location.verified_at = now
    if payload.authority_name is not None:
        location.authority_name = payload.authority_name.strip() or None
    if payload.authority_reference is not None:
        location.authority_reference = payload.authority_reference.strip() or None

    # Enforce operational invariant without auto-promoting any zone to AVAILABLE.
    if payload.legal_verification_status == LegalVerificationStatus.RESTRICTED_NO_PARKING:
        location.current_status = ParkingStatus.NOT_ALLOWED
    elif payload.legal_verification_status == LegalVerificationStatus.TEMPORARILY_CLAIMED:
        location.current_status = ParkingStatus.TEMPORARILY_CLAIMED
    elif location.current_status in (
        ParkingStatus.NOT_ALLOWED,
        ParkingStatus.TEMPORARILY_CLAIMED,
    ):
        location.current_status = ParkingStatus.UNKNOWN

    db.add(
        AuditLog(
            actor_user_id=principal.user_id,
            actor_role=principal.role,
            action=AuditAction.ZONE_VERIFICATION_UPDATED,
            target_type="parking_location",
            target_id=str(location.id),
            summary=(
                f"Legal verification changed {before_state['legal_verification_status']} -> "
                f"{payload.legal_verification_status.value}: {payload.reason.strip()}"
            ),
            before_state=before_state,
            after_state={
                "legal_verification_status": location.legal_verification_status.value,
                "current_status": location.current_status.value,
            },
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
    db.refresh(location)
    spaces = list(db.scalars(select(ParkingSpace).where(ParkingSpace.location_id == location.id)))
    return _to_location_out(location, spaces)


@router.post(
    "/zones/{location_id}/spaces",
    status_code=201,
    response_model=ParkingSpaceOut,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Add a vehicle-type parking space group inside a Nagpur location",
)
def add_parking_space_to_location(
    location_id: UUID,
    payload: ParkingSpaceCreate,
    request: Request,
    principal: AuthenticatedPrincipal = Depends(
        require_roles(UserRole.GOV_EMPLOYEE, UserRole.ADMIN)
    ),
    db: Session = Depends(get_db),
) -> ParkingSpaceOut:
    location = db.scalar(select(ParkingLocation).where(ParkingLocation.id == location_id))
    if location is None:
        raise AppError(status_code=404, code="ZONE_NOT_FOUND", message="Parking zone not found.")

    normalized_code = payload.space_code.strip().upper()
    existing_space = db.scalar(
        select(ParkingSpace).where(
            ParkingSpace.location_id == location.id,
            ParkingSpace.space_code == normalized_code,
        )
    )
    if existing_space is not None:
        raise AppError(
            status_code=409,
            code="SPACE_CODE_EXISTS",
            message=f"Space code '{normalized_code}' already exists in this location.",
        )

    space = ParkingSpace(
        location_id=location.id,
        space_code=normalized_code,
        vehicle_type=payload.vehicle_type,
        total_slots=payload.total_slots,
        available_slots=None,
        status=ParkingStatus.UNKNOWN,
        confidence_score=None,
    )
    db.add(space)
    db.flush()

    db.add(
        AuditLog(
            actor_user_id=principal.user_id,
            actor_role=principal.role,
            action=AuditAction.ZONE_UPDATED,
            target_type="parking_space",
            target_id=str(space.id),
            summary=(
                f"Added {payload.vehicle_type.value} space '{normalized_code}' "
                f"({payload.total_slots} slots) to '{location.name}'."
            ),
            after_state={
                "location_id": str(location.id),
                "space_code": normalized_code,
                "vehicle_type": payload.vehicle_type.value,
                "total_slots": payload.total_slots,
            },
            ip_address=request.client.host if request.client else None,
        )
    )
    db.commit()
    db.refresh(space)

    return ParkingSpaceOut(
        id=space.id,
        space_code=space.space_code,
        vehicle_type=space.vehicle_type,
        total_slots=space.total_slots,
        available_slots=None,
        effective_status=resolve_effective_parking_status(
            space.status,
            space.last_observed_at,
            space.observation_expires_at,
            legal_verification_status=location.legal_verification_status,
        ),
        confidence_score=space.confidence_score,
        last_observed_at=space.last_observed_at,
        observation_expires_at=space.observation_expires_at,
    )


@router.get(
    "/reports",
    response_model=List[AdminReportDetailOut],
    summary="List submitted citizen reports for Nagpur operational review",
)
def list_admin_reports(
    status: ReportStatus | None = Query(default=None),
    principal: AuthenticatedPrincipal = Depends(
        require_roles(UserRole.GOV_EMPLOYEE, UserRole.ADMIN)
    ),
    db: Session = Depends(get_db),
) -> List[AdminReportDetailOut]:
    stmt = select(DriverReport).order_by(DriverReport.created_at.desc())
    if status is not None:
        stmt = stmt.where(DriverReport.status == status)
    reports = list(db.scalars(stmt))
    if not reports:
        return []

    location_ids = list({r.location_id for r in reports})
    report_ids = [r.id for r in reports]
    locations = {
        loc.id: loc
        for loc in db.scalars(
            select(ParkingLocation).where(ParkingLocation.id.in_(location_ids))
        )
    }
    reviews = list(
        db.scalars(
            select(AdminReview)
            .where(AdminReview.report_id.in_(report_ids))
            .order_by(AdminReview.reviewed_at.desc())
        )
    )
    latest_review_by_report: Dict[UUID, AdminReview] = {}
    for rev in reviews:
        if rev.report_id not in latest_review_by_report:
            latest_review_by_report[rev.report_id] = rev

    output: List[AdminReportDetailOut] = []
    for report in reports:
        loc = locations.get(report.location_id)
        latest_review = latest_review_by_report.get(report.id)
        output.append(
            AdminReportDetailOut(
                id=report.id,
                location_id=report.location_id,
                location_name=loc.name if loc else "Unknown Nagpur Location",
                ward_or_locality=loc.ward_or_locality if loc else "Nagpur",
                reporter_user_id=report.reporter_user_id,
                category=report.category,
                claimed_condition=report.claimed_condition,
                description=report.description,
                status=report.status,
                auto_modified_availability=False,
                latest_review_notes=latest_review.review_notes if latest_review else None,
                latest_reviewer_id=(
                    latest_review.reviewer_user_id if latest_review else None
                ),
                reviewed_at=latest_review.reviewed_at if latest_review else None,
                created_at=report.created_at,
                updated_at=report.updated_at,
            )
        )
    return output


@router.get(
    "/employees",
    response_model=AdminEmployeesDirectoryOut,
    summary="List government employee onboarding applications and issued invites (ADMIN only)",
)
def list_employee_verifications_and_invites(
    principal: AuthenticatedPrincipal = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> AdminEmployeesDirectoryOut:
    verifications = list(
        db.scalars(
            select(EmployeeOnboardingVerification).order_by(
                EmployeeOnboardingVerification.created_at.desc()
            )
        )
    )
    user_ids = [v.user_id for v in verifications]
    users_by_id: Dict[UUID, User] = {}
    if user_ids:
        users_by_id = {
            u.id: u for u in db.scalars(select(User).where(User.id.in_(user_ids)))
        }

    verification_items: List[AdminEmployeeVerificationOut] = []
    for ver in verifications:
        usr = users_by_id.get(ver.user_id)
        if usr is None:
            continue
        verification_items.append(
            AdminEmployeeVerificationOut(
                verification_id=ver.id,
                user_id=usr.id,
                full_name=usr.full_name,
                email=usr.email,
                phone_number=usr.phone_number,
                email_verified=bool(usr.email_verified),
                phone_verified=bool(usr.phone_verified),
                account_verified=bool(usr.email_verified and usr.phone_verified),
                is_active=bool(usr.is_active),
                role=usr.role,
                employee_code=ver.employee_code,
                department_name=ver.department_name,
                designation=ver.designation,
                status=ver.status,
                consent_recorded_at=ver.consent_recorded_at,
                reviewed_by_admin_id=ver.reviewed_by_admin_id,
                review_notes=ver.review_notes,
                reviewed_at=ver.reviewed_at,
                created_at=ver.created_at,
            )
        )

    invites = list(
        db.scalars(
            select(EmployeeInviteCode).order_by(EmployeeInviteCode.created_at.desc())
        )
    )
    invite_items = [
        AdminEmployeeInviteOut(
            id=inv.id,
            department_name=inv.department_name,
            assigned_ward=inv.assigned_ward,
            target_email=inv.target_email,
            expires_at=inv.expires_at,
            used_at=inv.used_at,
            created_at=inv.created_at,
        )
        for inv in invites
    ]

    return AdminEmployeesDirectoryOut(
        verifications=verification_items,
        invites=invite_items,
    )


@router.get(
    "/users",
    response_model=List[AdminUserVerificationOut],
    summary="List registered account verification statuses for administrators (ADMIN only)",
)
def list_users_verification_status(
    verification_filter: str = Query(
        default="ALL",
        pattern=r"^(ALL|VERIFIED|UNVERIFIED|EMAIL_PENDING|MOBILE_PENDING)$",
    ),
    role: Optional[UserRole] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=200),
    principal: AuthenticatedPrincipal = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> List[AdminUserVerificationOut]:
    stmt = select(User).order_by(User.created_at.desc()).limit(limit)
    if role is not None:
        stmt = select(User).where(User.role == role).order_by(User.created_at.desc()).limit(limit)

    users = list(db.scalars(stmt))
    results: List[AdminUserVerificationOut] = []
    for usr in users:
        email_ok = bool(usr.email_verified)
        phone_ok = bool(usr.phone_verified)
        account_ok = email_ok and phone_ok
        if verification_filter == "VERIFIED" and not account_ok:
            continue
        if verification_filter == "UNVERIFIED" and account_ok:
            continue
        if verification_filter == "EMAIL_PENDING" and email_ok:
            continue
        if verification_filter == "MOBILE_PENDING" and phone_ok:
            continue

        results.append(
            AdminUserVerificationOut(
                id=usr.id,
                full_name=usr.full_name,
                email=usr.email,
                phone_number=usr.phone_number,
                role=usr.role,
                employee_verification_status=usr.employee_verification_status,
                email_verified=email_ok,
                phone_verified=phone_ok,
                account_verified=account_ok,
                is_active=bool(usr.is_active),
                created_at=usr.created_at,
            )
        )
    return results


@router.get(
    "/audit-logs",
    response_model=List[AuditLogOut],
    summary="Inspect append-only administrative and security audit logs (ADMIN only)",
)
def list_audit_logs(
    limit: int = Query(default=40, ge=1, le=200),
    principal: AuthenticatedPrincipal = Depends(require_roles(UserRole.ADMIN)),
    db: Session = Depends(get_db),
) -> List[AuditLogOut]:
    logs = list(
        db.scalars(select(AuditLog).order_by(AuditLog.created_at.desc()).limit(limit))
    )
    actor_ids = list({entry.actor_user_id for entry in logs if entry.actor_user_id})
    actors_by_id: Dict[UUID, User] = {}
    if actor_ids:
        actors_by_id = {
            u.id: u for u in db.scalars(select(User).where(User.id.in_(actor_ids)))
        }

    return [
        AuditLogOut(
            id=entry.id,
            actor_user_id=entry.actor_user_id,
            actor_name=actors_by_id[entry.actor_user_id].full_name
            if entry.actor_user_id and entry.actor_user_id in actors_by_id
            else None,
            actor_email=actors_by_id[entry.actor_user_id].email
            if entry.actor_user_id and entry.actor_user_id in actors_by_id
            else None,
            actor_role=entry.actor_role,
            action=entry.action,
            target_type=entry.target_type,
            target_id=entry.target_id,
            summary=entry.summary,
            before_state=entry.before_state,
            after_state=entry.after_state,
            ip_address=entry.ip_address,
            created_at=entry.created_at,
        )
        for entry in logs
    ]
