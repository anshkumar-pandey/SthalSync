"""Export all ORM models so SQLAlchemy and Alembic register every table."""

from app.models.audit import AuditLog
from app.models.enums import (
    AuditAction,
    EmployeeVerificationStatus,
    LegalVerificationStatus,
    ParkingCategory,
    ParkingStatus,
    PermitStatus,
    ReportStatus,
    UserRole,
    VehicleType,
)
from app.models.parking import (
    AvailabilityObservation,
    ParkingLocation,
    ParkingSpace,
    SavedLocation,
)
from app.models.permit import PermitApplication, PermitCategoryModel, PermitRecord
from app.models.report import AdminReview, DriverReport
from app.models.user import EmployeeInviteCode, EmployeeOnboardingVerification, User

__all__ = [
    "AdminReview",
    "AuditAction",
    "AuditLog",
    "AvailabilityObservation",
    "DriverReport",
    "EmployeeInviteCode",
    "EmployeeOnboardingVerification",
    "EmployeeVerificationStatus",
    "LegalVerificationStatus",
    "ParkingCategory",
    "ParkingLocation",
    "ParkingSpace",
    "ParkingStatus",
    "PermitApplication",
    "PermitCategoryModel",
    "PermitRecord",
    "PermitStatus",
    "ReportStatus",
    "SavedLocation",
    "User",
    "UserRole",
    "VehicleType",
]
