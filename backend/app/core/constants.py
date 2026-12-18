"""Core domain constants for SthalSync (Nagpur, Maharashtra, India)."""

from enum import Enum


class ParkingStatus(str, Enum):
    """Exact canonical parking availability states."""

    AVAILABLE = "AVAILABLE"
    OCCUPIED = "OCCUPIED"
    UNKNOWN = "UNKNOWN"
    NOT_ALLOWED = "NOT_ALLOWED"
    TEMPORARILY_CLAIMED = "TEMPORARILY_CLAIMED"


class UserRole(str, Enum):
    """Server-enforced RBAC roles. ADMIN is never assignable via public signup."""

    DRIVER = "DRIVER"
    GOV_EMPLOYEE = "GOV_EMPLOYEE"
    ADMIN = "ADMIN"


# Nagpur Municipal Corporation & Urban Agglomeration bounds (WGS84)
NAGPUR_CENTER_LAT = 21.1458
NAGPUR_CENTER_LNG = 79.0882
NAGPUR_MIN_LAT = 20.9500
NAGPUR_MAX_LAT = 21.3000
NAGPUR_MIN_LNG = 78.9000
NAGPUR_MAX_LNG = 79.2500
