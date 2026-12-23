"""Driver report submission routes (never mutate availability automatically)."""

from typing import Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends
from geoalchemy2.elements import WKTElement
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.rate_limit import enforce_rate_limit
from app.core.security import get_verified_principal
from app.db.session import get_db
from app.models.enums import ReportStatus
from app.models.parking import ParkingLocation
from app.models.report import AdminReview, DriverReport
from app.schemas.auth import AuthenticatedPrincipal
from app.schemas.report import DriverReportCreate, DriverReportOut
from app.services.parking_logic import can_citizen_report_set_available

router = APIRouter(prefix="/reports", tags=["reports"])


@router.post(
    "",
    status_code=201,
    response_model=DriverReportOut,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Submit a driver parking report (queues for admin review; never alters availability)",
)
def submit_driver_report(
    payload: DriverReportCreate,
    principal: AuthenticatedPrincipal = Depends(get_verified_principal),
    db: Session = Depends(get_db),
) -> DriverReportOut:
    if principal.user_id is None:
        raise AppError(status_code=403, code="PROFILE_NOT_REGISTERED", message="User profile missing.")

    location = db.scalar(select(ParkingLocation).where(ParkingLocation.id == payload.location_id))
    if location is None:
        raise AppError(status_code=404, code="ZONE_NOT_FOUND", message="Parking zone not found.")

    reporter_geo = None
    if payload.reporter_latitude is not None and payload.reporter_longitude is not None:
        reporter_geo = WKTElement(
            f"POINT({payload.reporter_longitude} {payload.reporter_latitude})", srid=4326
        )

    report = DriverReport(
        location_id=location.id,
        reporter_user_id=principal.user_id,
        category=payload.category.strip(),
        claimed_condition=payload.claimed_condition.strip() if payload.claimed_condition else None,
        description=payload.description.strip() if payload.description else None,
        reporter_coordinates=reporter_geo,
        status=ReportStatus.PENDING,
    )
    db.add(report)
    db.commit()
    db.refresh(report)

    return DriverReportOut(
        id=report.id,
        location_id=report.location_id,
        location_name=location.name,
        ward_or_locality=location.ward_or_locality,
        reporter_user_id=report.reporter_user_id,
        category=report.category,
        claimed_condition=report.claimed_condition,
        description=report.description,
        status=report.status,
        auto_modified_availability=can_citizen_report_set_available(),
        latest_review_notes=None,
        reviewed_at=None,
        created_at=report.created_at,
        updated_at=report.updated_at,
    )


@router.get("/me", response_model=List[DriverReportOut], summary="List reports submitted by current user")
def list_my_reports(
    principal: AuthenticatedPrincipal = Depends(get_verified_principal),
    db: Session = Depends(get_db),
) -> List[DriverReportOut]:
    reports = list(
        db.scalars(
            select(DriverReport)
            .where(DriverReport.reporter_user_id == principal.user_id)
            .order_by(DriverReport.created_at.desc())
        )
    )
    if not reports:
        return []

    loc_ids = list({r.location_id for r in reports})
    report_ids = [r.id for r in reports]
    locations = list(
        db.scalars(select(ParkingLocation).where(ParkingLocation.id.in_(loc_ids)))
    )
    loc_by_id: Dict[UUID, ParkingLocation] = {loc.id: loc for loc in locations}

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

    return [
        DriverReportOut(
            id=r.id,
            location_id=r.location_id,
            location_name=loc_by_id[r.location_id].name if r.location_id in loc_by_id else None,
            ward_or_locality=(
                loc_by_id[r.location_id].ward_or_locality if r.location_id in loc_by_id else None
            ),
            reporter_user_id=r.reporter_user_id,
            category=r.category,
            claimed_condition=r.claimed_condition,
            description=r.description,
            status=r.status,
            auto_modified_availability=False,
            latest_review_notes=(
                latest_review_by_report[r.id].review_notes
                if r.id in latest_review_by_report
                else None
            ),
            reviewed_at=(
                latest_review_by_report[r.id].reviewed_at
                if r.id in latest_review_by_report
                else None
            ),
            created_at=r.created_at,
            updated_at=r.updated_at,
        )
        for r in reports
    ]
