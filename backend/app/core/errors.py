"""Structured API error types and centralized exception handlers."""

import logging
import re
from typing import Any, Dict, Optional

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError, ProgrammingError, SQLAlchemyError

logger = logging.getLogger("sthalsync.api")

_CREDENTIAL_URI_RE = re.compile(r"([a-zA-Z0-9+._-]+://[^:\s/@]+:)([^@\s]+)(@)")
_PASSWORD_KV_RE = re.compile(r"(password\s*=\s*)(\S+)", re.IGNORECASE)
_BEARER_RE = re.compile(r"(Bearer\s+)[A-Za-z0-9\-._~+/]+=*", re.IGNORECASE)
_PEM_KEY_RE = re.compile(
    r"-----BEGIN [A-Z ]+PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+PRIVATE KEY-----"
)


def redact_sensitive_text(message: str) -> str:
    """Strip credentials, tokens, and private keys from log messages."""
    redacted = _CREDENTIAL_URI_RE.sub(r"\1[redacted]\3", message)
    redacted = _PASSWORD_KV_RE.sub(r"\1[redacted]", redacted)
    redacted = _BEARER_RE.sub(r"\1[redacted]", redacted)
    redacted = _PEM_KEY_RE.sub("[redacted-private-key]", redacted)
    return redacted


class AppError(Exception):
    """Domain/infrastructure error mapped to structured JSON responses."""

    def __init__(
        self,
        status_code: int,
        code: str,
        message: str,
        details: Optional[Dict[str, Any]] = None,
    ) -> None:
        super().__init__(message)
        self.status_code = status_code
        self.code = code
        self.message = message
        self.details = details


def _build_error_payload(
    code: str,
    message: str,
    request: Request,
    details: Optional[Any] = None,
) -> Dict[str, Any]:
    payload: Dict[str, Any] = {
        "error": {
            "code": code,
            "message": message,
            "path": request.url.path,
        }
    }
    if details is not None:
        payload["error"]["details"] = details
    return payload


def register_exception_handlers(app: FastAPI) -> None:
    """Attach consistent JSON error handlers to the FastAPI application."""

    @app.exception_handler(AppError)
    async def handle_app_error(request: Request, exc: AppError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=_build_error_payload(exc.code, exc.message, request, exc.details),
        )

    @app.exception_handler(HTTPException)
    async def handle_http_exception(request: Request, exc: HTTPException) -> JSONResponse:
        code = f"HTTP_{exc.status_code}"
        message = str(exc.detail) if exc.detail else "Request failed"
        return JSONResponse(
            status_code=exc.status_code,
            content=_build_error_payload(code, message, request),
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(
        request: Request, exc: RequestValidationError
    ) -> JSONResponse:
        sanitized_errors = [
            {
                "loc": list(err.get("loc", ())),
                "msg": err.get("msg", "Invalid value"),
                "type": err.get("type", "value_error"),
            }
            for err in exc.errors()
        ]
        return JSONResponse(
            status_code=422,
            content=_build_error_payload(
                "VALIDATION_ERROR",
                "Request validation failed.",
                request,
                sanitized_errors,
            ),
        )

    @app.exception_handler(SQLAlchemyError)
    async def handle_sqlalchemy_error(
        request: Request, exc: SQLAlchemyError
    ) -> JSONResponse:
        orig = getattr(exc, "orig", None)
        sqlstate = getattr(orig, "sqlstate", None) or getattr(orig, "pgcode", None)
        sanitized_reason = redact_sensitive_text(str(orig or exc))
        logger.error(
            "Database query error on %s %s (%s, sqlstate=%s): %s",
            request.method,
            request.url.path,
            type(exc).__name__,
            sqlstate,
            sanitized_reason,
        )
        if isinstance(exc, IntegrityError):
            return JSONResponse(
                status_code=409,
                content=_build_error_payload(
                    "DATABASE_CONFLICT",
                    "This operation conflicts with an existing database record.",
                    request,
                ),
            )
        if isinstance(exc, ProgrammingError):
            return JSONResponse(
                status_code=503,
                content=_build_error_payload(
                    "DATABASE_SCHEMA_ERROR",
                    "Database schema or query failed. Ensure latest Alembic migrations are applied.",
                    request,
                ),
            )
        return JSONResponse(
            status_code=503,
            content=_build_error_payload(
                "DATABASE_UNAVAILABLE",
                "Unable to communicate with the SthalSync PostgreSQL database. Check Render DATABASE_URL and Supabase pooler connectivity.",
                request,
            ),
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_error(
        request: Request, exc: Exception
    ) -> JSONResponse:
        logger.error(
            "Unhandled exception on %s %s (%s): %s",
            request.method,
            request.url.path,
            type(exc).__name__,
            redact_sensitive_text(str(exc)),
        )
        return JSONResponse(
            status_code=500,
            content=_build_error_payload(
                "INTERNAL_SERVER_ERROR",
                "An unexpected server error occurred.",
                request,
            ),
        )
