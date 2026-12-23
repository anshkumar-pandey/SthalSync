"""Tests for health endpoint, CORS headers, URL normalization, structured errors, and rate limiting."""

from sqlalchemy.exc import IntegrityError, OperationalError

from app.core import config as config_module
from app.core.errors import AppError, redact_sensitive_text
from app.core.rate_limit import InMemoryRateLimiter
from app.db.session import (
    build_sqlalchemy_database_url,
    get_database_connect_args,
    get_db,
    sanitize_database_url,
)
from app.main import create_app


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


def test_database_url_normalization_handles_supabase_pooler_and_special_characters():
    pooler_url = build_sqlalchemy_database_url(
        "postgresql://postgres.projref:MyP%40ss%232026%2F@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"
    )
    assert pooler_url.drivername == "postgresql+psycopg"
    assert pooler_url.username == "postgres.projref"
    assert pooler_url.password == "MyP@ss#2026/"
    assert pooler_url.host == "aws-0-ap-south-1.pooler.supabase.com"
    assert pooler_url.port == 5432
    assert pooler_url.database == "postgres"
    assert pooler_url.query.get("sslmode") == "require"
    assert get_database_connect_args(pooler_url) == {"connect_timeout": 10}

    tx_pooler = build_sqlalchemy_database_url(
        "postgres://postgres.projref:p@ss#1@aws-0-ap-south-1.pooler.supabase.com:6543/postgres"
    )
    assert tx_pooler.drivername == "postgresql+psycopg"
    assert tx_pooler.host == "aws-0-ap-south-1.pooler.supabase.com"
    assert tx_pooler.password == "p@ss#1"
    assert tx_pooler.query.get("sslmode") == "require"
    assert get_database_connect_args(tx_pooler) == {
        "connect_timeout": 10,
        "prepare_threshold": None,
    }

    local_url = build_sqlalchemy_database_url("postgresql+psycopg2://postgres:dev@localhost:5432/sthalsync")
    assert local_url.drivername == "postgresql+psycopg"
    assert "sslmode" not in local_url.query


def test_sanitize_and_redact_never_expose_secrets():
    raw = "postgresql://postgres.abc:SuperSecret%4099@aws-0-ap-south-1.pooler.supabase.com:5432/postgres"
    sanitized = sanitize_database_url(raw)
    assert "SuperSecret" not in sanitized
    assert "%4099" not in sanitized
    assert "aws-0-ap-south-1.pooler.supabase.com:5432/postgres" in sanitized

    redacted = redact_sensitive_text(
        f"Failed connecting to {raw} with Bearer eyJhbGciOiJIUzI1NiJ9"
    )
    assert "SuperSecret" not in redacted
    assert "eyJhbGciOiJIUzI1NiJ9" not in redacted
    assert "[redacted]" in redacted


def test_cors_strips_trailing_slash_and_allows_vercel_origin(monkeypatch):
    monkeypatch.setattr(
        config_module,
        "get_settings",
        lambda: config_module.Settings(
            _env_file=None,
            cors_origins="https://sthal-sync.vercel.app/",
            database_url="",
            firebase_project_id="",
        ),
    )
    settings = config_module.get_settings()
    assert settings.cors_origin_list == ["https://sthal-sync.vercel.app"]


def test_sqlalchemy_operational_error_returns_structured_503_with_cors(monkeypatch):
    monkeypatch.setattr(
        "app.main.get_settings",
        lambda: config_module.Settings(
            _env_file=None,
            cors_origins="https://sthal-sync.vercel.app",
            database_url="",
            firebase_project_id="",
        ),
    )
    app = create_app()

    class _FailingSession:
        def scalars(self, _stmt):
            raise OperationalError("SELECT 1", {}, Exception("Network is unreachable"))

    def _yield_failing_db():
        yield _FailingSession()

    app.dependency_overrides[get_db] = _yield_failing_db

    from fastapi.testclient import TestClient

    with TestClient(app, raise_server_exceptions=False) as client:
        resp = client.get(
            "/api/v1/parking/zones",
            headers={"Origin": "https://sthal-sync.vercel.app"},
        )
    assert resp.status_code == 503
    assert resp.headers.get("access-control-allow-origin") == "https://sthal-sync.vercel.app"
    assert resp.json()["error"]["code"] == "DATABASE_UNAVAILABLE"


def test_sqlalchemy_integrity_error_returns_409(app_and_client):
    app, client = app_and_client

    class _ConflictSession:
        def scalars(self, _stmt):
            raise IntegrityError("INSERT", {}, Exception("duplicate key value"))

    def _yield_conflict_db():
        yield _ConflictSession()

    app.dependency_overrides[get_db] = _yield_conflict_db
    resp = client.get("/api/v1/parking/zones")
    assert resp.status_code == 409
    assert resp.json()["error"]["code"] == "DATABASE_CONFLICT"


def test_health_endpoint_reports_degraded_when_configured_db_is_unreachable(
    app_and_client, monkeypatch
):
    _, client = app_and_client
    configured_settings = config_module.Settings(
        _env_file=None,
        database_url="postgresql://postgres.ref:pass@aws-0-ap-south-1.pooler.supabase.com:5432/postgres",
        firebase_project_id="sthalsync-prod",
        firebase_client_email="svc@sthalsync-prod.iam.gserviceaccount.com",
        firebase_private_key="dummy-key",
    )
    monkeypatch.setattr("app.api.v1.health.get_settings", lambda: configured_settings)
    monkeypatch.setattr(
        "app.api.v1.health.check_database_connectivity",
        lambda: (False, "DATABASE_UNAVAILABLE"),
    )
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "degraded"
    assert body["database_configured"] is True
    assert body["database_reachable"] is False
    assert body["database_error_code"] == "DATABASE_UNAVAILABLE"


def test_api_responses_include_no_store_cache_control_headers(
    app_and_client, unconfigured_env
):
    _, client = app_and_client
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    assert "no-store" in resp.headers.get("cache-control", "")
    assert resp.headers.get("pragma") == "no-cache"
