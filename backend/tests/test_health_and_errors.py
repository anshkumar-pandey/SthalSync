"""Tests for health endpoint, CORS headers, structured errors, and rate limiting."""

from app.core.errors import AppError
from app.core.rate_limit import InMemoryRateLimiter


def test_health_endpoint_reports_nagpur_scope_and_unconfigured_defaults(
    app_and_client, unconfigured_env
):
    _, client = app_and_client
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["city"] == "Nagpur"
    assert body["state"] == "Maharashtra"
    assert body["country"] == "India"
    assert body["firebase_configured"] is False
    assert body["database_configured"] is False


def test_cors_allows_configured_vite_origin(app_and_client):
    _, client = app_and_client
    resp = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:5173",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert resp.status_code == 200
    assert resp.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_missing_database_configuration_returns_structured_503(
    app_and_client, unconfigured_env
):
    _, client = app_and_client
    resp = client.get("/api/v1/parking/zones")
    assert resp.status_code == 503
    payload = resp.json()
    assert payload["error"]["code"] == "DATABASE_NOT_CONFIGURED"
    assert payload["error"]["path"] == "/api/v1/parking/zones"


def test_in_memory_rate_limiter_enforces_threshold():
    limiter = InMemoryRateLimiter(max_requests=2, window_seconds=60)
    limiter.check("127.0.0.1:/api/v1/reports")
    limiter.check("127.0.0.1:/api/v1/reports")
    try:
        limiter.check("127.0.0.1:/api/v1/reports")
        assert False, "Expected AppError 429 on 3rd request"
    except AppError as exc:
        assert exc.status_code == 429
        assert exc.code == "RATE_LIMIT_EXCEEDED"
