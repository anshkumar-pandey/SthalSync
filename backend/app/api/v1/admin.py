"""RBAC-protected Administrative & Operations endpoints."""

import secrets
from datetime import datetime, timedelta, timezone
from typing import Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends, Request
from geoalchemy2.elements import WKTElement
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.v1.auth import hash_invite_code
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
from app.models.parking import ParkingLocation
from app.models.report import AdminReview, DriverReport
from app.models.user import EmployeeInviteCode, EmployeeOnboardingVerification, User
from app.schemas.analytics import AdminAnalyticsSummary, FreshnessMetrics, ZoneUtilisationItem
from app.schemas.auth import (
    AuthenticatedPrincipal,
    EmployeeInviteCreateRequest,
    EmployeeVerificationDecisionRequest,
)
from app.schemas.common import MessageResponse
from app.schemas.parking import ParkingLocationCreate, ParkingLocationOut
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
