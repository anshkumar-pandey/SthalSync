"""Environment-driven application settings without hardcoded secrets."""

from functools import lru_cache
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application configuration loaded from backend/.env and environment variables."""

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = "SthalSync API"
    app_env: str = "development"
    app_version: str = "0.1.0"
    api_v1_prefix: str = "/api/v1"
    debug: bool = False

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Geographical scope: Nagpur, Maharashtra, India
    city_name: str = "Nagpur"
    city_state: str = "Maharashtra"
    city_country: str = "India"
    default_map_center_lat: float = 21.1458
    default_map_center_lng: float = 79.0882
    nagpur_min_lat: float = 20.9500
    nagpur_max_lat: float = 21.3000
    nagpur_min_lng: float = 78.9000
    nagpur_max_lng: float = 79.2500

    # Telemetry & Security
    observation_default_ttl_seconds: int = 900
    rate_limit_requests_per_minute: int = 60

    # External Services (supplied manually via .env)
    database_url: str = ""
    firebase_project_id: str = ""
    firebase_credentials_path: str = ""
    firebase_client_email: str = ""
    firebase_private_key: str = ""

    @field_validator("observation_default_ttl_seconds")
    @classmethod
    def validate_ttl(cls, value: int) -> int:
        if value < 60:
            raise ValueError("observation_default_ttl_seconds must be at least 60 seconds")
        return value

    @property
    def cors_origin_list(self) -> List[str]:
        return [origin.strip().rstrip("/") for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_database_configured(self) -> bool:
        url = self.database_url.strip()
        if not url:
            return False
        placeholder_tokens = ("<YOUR_DB_PASSWORD>", "<YOUR_SUPABASE_PROJECT_REF>")
        return not any(token in url for token in placeholder_tokens)

    @property
    def is_firebase_configured(self) -> bool:
        pid = self.firebase_project_id.strip()
        if not pid or "<YOUR_FIREBASE_PROJECT_ID>" in pid:
            return False
        has_json_path = bool(self.firebase_credentials_path.strip())
        has_inline_creds = bool(
            self.firebase_client_email.strip() and self.firebase_private_key.strip()
        )
        return has_json_path or has_inline_creds


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
