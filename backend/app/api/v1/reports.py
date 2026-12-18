"""Driver report submission routes (never mutate availability automatically)."""

from typing import List

from fastapi import APIRouter, Depends
from geoalchemy2.elements import WKTElement
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.rate_limit import enforce_rate_limit
from app.core.security import get_current_principal
from app.db.session import get_db
from app.models.enums import ReportStatus
from app.models.parking import ParkingLocation
from app.models.report import DriverReport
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
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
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
        reporter_user_id=report.reporter_user_id,
        category=report.category,
        claimed_condition=report.claimed_condition,
        description=report.description,
        status=report.status,
        auto_modified_availability=can_citizen_report_set_available(),
        created_at=report.created_at,
        updated_at=report.updated_at,
    )


@router.get("/me", response_model=List[DriverReportOut], summary="List reports submitted by current user")
def list_my_reports(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: Session = Depends(get_db),
) -> List[DriverReportOut]:
    reports = list(
        db.scalars(
            select(DriverReport)
            .where(DriverReport.reporter_user_id == principal.user_id)
            .order_by(DriverReport.created_at.desc())
        )
    )
    return [
        DriverReportOut(
            id=r.id,
            location_id=r.location_id,
            reporter_user_id=r.reporter_user_id,
            category=r.category,
            claimed_condition=r.claimed_condition,
            description=r.description,
            status=r.status,
            auto_modified_availability=False,
            created_at=r.created_at,
            updated_at=r.updated_at,
        )
        for r in reports
    ]
