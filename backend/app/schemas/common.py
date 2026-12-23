"""Shared API envelope and health schemas."""

from typing import Any, Dict, Optional

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    city: str
    state: str
    country: str
    firebase_configured: bool
    database_configured: bool
    database_reachable: Optional[bool] = None
    database_error_code: Optional[str] = None


class MessageResponse(BaseModel):
    message: str


class ErrorDetail(BaseModel):
    code: str
    message: str
    path: str
    details: Optional[Any] = None


class ErrorEnvelope(BaseModel):
    error: ErrorDetail


class AvailabilityRuleSummary(BaseModel):
    allowed_states: list[str]
    stale_fallback_state: str
    confidence_stored_separately: bool
    citizen_report_can_prove_available: bool
    extra: Optional[Dict[str, Any]] = None
