"""Permit discovery and driver application endpoints."""

from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.errors import AppError
from app.core.rate_limit import enforce_rate_limit
from app.core.security import get_current_principal
from app.db.session import get_db
from app.models.enums import PermitStatus
from app.models.permit import PermitApplication, PermitCategoryModel, PermitRecord
from app.schemas.auth import AuthenticatedPrincipal
from app.schemas.common import MessageResponse
from app.schemas.permit import PermitApplicationCreate, PermitCategoryOut, PermitRecordOut

router = APIRouter(prefix="/permits", tags=["permits"])


@router.get("/categories", response_model=List[PermitCategoryOut], summary="List configured Nagpur permit categories")
def list_permit_categories(db: Session = Depends(get_db)) -> List[PermitCategoryOut]:
    categories = list(
        db.scalars(select(PermitCategoryModel).where(PermitCategoryModel.is_active.is_(True)))
    )
    return [PermitCategoryOut.model_validate(c, from_attributes=True) for c in categories]


@router.get("/me", response_model=List[PermitRecordOut], summary="List permits owned by current user")
def list_my_permits(
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: Session = Depends(get_db),
) -> List[PermitRecordOut]:
    records = list(
        db.scalars(
            select(PermitRecord)
            .where(PermitRecord.user_id == principal.user_id)
            .order_by(PermitRecord.created_at.desc())
        )
    )
    return [PermitRecordOut.model_validate(r, from_attributes=True) for r in records]


@router.post(
    "/applications",
    status_code=201,
    response_model=MessageResponse,
    dependencies=[Depends(enforce_rate_limit)],
    summary="Submit a permit application for municipal review",
)
def submit_permit_application(
    payload: PermitApplicationCreate,
    principal: AuthenticatedPrincipal = Depends(get_current_principal),
    db: Session = Depends(get_db),
) -> MessageResponse:
    category = db.scalar(
        select(PermitCategoryModel).where(PermitCategoryModel.id == payload.category_id)
    )
    if category is None:
        raise AppError(
            status_code=404, code="PERMIT_CATEGORY_NOT_FOUND", message="Permit category not found."
        )

    application = PermitApplication(
        user_id=principal.user_id,
        category_id=category.id,
        vehicle_registration=payload.vehicle_registration.strip().upper(),
        supporting_notes=payload.supporting_notes.strip() if payload.supporting_notes else None,
        status=PermitStatus.PENDING,
    )
    db.add(application)
    db.commit()
    return MessageResponse(message="Permit application queued for municipal verification.")
