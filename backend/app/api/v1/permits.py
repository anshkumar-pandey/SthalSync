"""Permit discovery and driver application endpoints."""

from typing import Dict, List
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.rate_limit import enforce_rate_limit
from app.core.security import get_verified_principal
from app.db.session import get_db
from app.models.enums import PermitStatus
from app.models.permit import PermitApplication, PermitCategoryModel, PermitRecord
from app.schemas.auth import AuthenticatedPrincipal
from app.schemas.permit import (
    PermitApplicationCreate,
    PermitApplicationOut,
    PermitCategoryOut,
    PermitRecordOut,
)

router = APIRouter(prefix="/permits", tags=["permits"])


@router.get("/categories", response_model=List[PermitCategoryOut], summary="List configured Nagpur permit categories")
def list_permit_categories(db: Session = Depends(get_db)) -> List[PermitCategoryOut]:
    categories = list(
        db.scalars(select(PermitCategoryModel).where(PermitCategoryModel.is_active.is_(True)))
    )
    return [PermitCategoryOut.model_validate(c, from_attributes=True) for c in categories]


@router.get("/me", response_model=List[PermitRecordOut], summary="List permits owned by current user")
def list_my_permits(
    principal: AuthenticatedPrincipal = Depends(get_verified_principal),
    db: Session = Depends(get_db),
) -> List[PermitRecordOut]:
    records = list(
        db.scalars(
            select(PermitRecord)
            .where(PermitRecord.user_id == principal.user_id)
            .order_by(PermitRecord.created_at.desc())
        )
    )
    if not records:
        return []

    cat_ids = list({r.category_id for r in records})
    categories = list(
        db.scalars(select(PermitCategoryModel).where(PermitCategoryModel.id.in_(cat_ids)))
    )
    cat_names: Dict[UUID, str] = {c.id: c.name for c in categories}

    return [
        PermitRecordOut(
            id=r.id,
            user_id=r.user_id,
            category_id=r.category_id,
            category_name=cat_names.get(r.category_id),
            vehicle_registration=r.vehicle_registration,
            vehicle_type=r.vehicle_type,
            nagpur_zone_label=r.nagpur_zone_label,
            status=r.status,
            valid_from=r.valid_from,
            valid_until=r.valid_until,
            created_at=r.created_at,
        )
        for r in records
    ]


@router.get(
    "/applications/me",
    response_model=List[PermitApplicationOut],
    summary="List permit applications submitted by current user",
)
def list_my_permit_applications(
    principal: AuthenticatedPrincipal = Depends(get_verified_principal),
    db: Session = Depends(get_db),
) -> List[PermitApplicationOut]:
    apps = list(
        db.scalars(
            select(PermitApplication)
            .where(PermitApplication.user_id == principal.user_id)
            .order_by(PermitApplication.submitted_at.desc())
        )
    )
    if not apps:
        return []

    cat_ids = list({a.category_id for a in apps})
    categories = list(
        db.scalars(select(PermitCategoryModel).where(PermitCategoryModel.id.in_(cat_ids)))
    )
    cat_names: Dict[UUID, str] = {c.id: c.name for c in categories}

    return [
        PermitApplicationOut(
            id=a.id,
            user_id=a.user_id,
            category_id=a.category_id,
            category_name=cat_names.get(a.category_id),
            vehicle_registration=a.vehicle_registration,
            supporting_notes=a.supporting_notes,
            status=a.status,
            review_notes=a.review_notes,
            submitted_at=a.submitted_at,
            updated_at=a.updated_at,
        )
        for a in apps
    ]


@router.post(
    "/applications",
    status_code=201,
    response_model=PermitApplicationOut,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Submit a permit application for municipal review",
)
def submit_permit_application(
    payload: PermitApplicationCreate,
    principal: AuthenticatedPrincipal = Depends(get_verified_principal),
    db: Session = Depends(get_db),
) -> PermitApplicationOut:
    category = db.scalar(
        select(PermitCategoryModel).where(
            PermitCategoryModel.id == payload.category_id,
            PermitCategoryModel.is_active.is_(True),
        )
    )
    if category is None:
        raise AppError(
            status_code=404,
            code="PERMIT_CATEGORY_NOT_FOUND",
            message="Active permit category not found.",
        )

    clean_notes = payload.supporting_notes.strip() if payload.supporting_notes else ""
    combined_notes = (
        f"[{payload.vehicle_type.value}] {clean_notes}".strip()
        if clean_notes
        else f"[{payload.vehicle_type.value}]"
    )

    application = PermitApplication(
        user_id=principal.user_id,
        category_id=category.id,
        vehicle_registration=payload.vehicle_registration.strip().upper(),
        supporting_notes=combined_notes,
        status=PermitStatus.PENDING,
    )
    db.add(application)
    db.commit()
    db.refresh(application)

    return PermitApplicationOut(
        id=application.id,
        user_id=application.user_id,
        category_id=application.category_id,
        category_name=category.name,
        vehicle_registration=application.vehicle_registration,
        supporting_notes=application.supporting_notes,
        status=application.status,
        review_notes=application.review_notes,
        submitted_at=application.submitted_at,
        updated_at=application.updated_at,
    )
