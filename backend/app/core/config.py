from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """Application settings loaded from environment variables with safe defaults."""

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application & API
    app_name: str = "MINI"
    app_env: Literal["development", "test", "staging", "production"] = "development"
    api_v1_prefix: str = "/api/v1"
    log_level: str = "INFO"

    frontend_url: str = "http://localhost:3000"
    backend_url: str = "http://localhost:8000"
    cors_origins: str = "http://localhost:3000"

    # Database & Career Memory (Optional during foundation startup)
    database_url: SecretStr | None = None
    chroma_persist_directory: str | None = None
    chroma_collection_prefix: str = "mini_career_memory"
    chroma_embedding_model: str = "BAAI/bge-small-en-v1.5"

    # Authentication & OTP (Backend Only)
    auth_jwt_secret: SecretStr | None = None
    auth_jwt_algorithm: str = "HS256"
    auth_access_token_expire_minutes: int = Field(default=15, ge=1, le=120)
    auth_refresh_token_expire_days: int = Field(default=14, ge=1, le=90)
    otp_expire_minutes: int = Field(default=10, ge=1, le=60)

    # Email & OTP Delivery
    smtp_host: str | None = None
    smtp_port: int = Field(default=587, ge=1, le=65535)
    smtp_user: str | None = None
    smtp_password: SecretStr | None = None
    email_from: str | None = None

    # Multi-Provider AI Router
    ai_provider_priority: str = "openrouter,groq,cerebras,cloudflare,gemini,ollama"
    ai_provider_order_override: str = Field(
        default="openrouter,groq,cerebras,cloudflare",
        validation_alias="AI_PROVIDER_ORDER",
    )
    ai_request_timeout_seconds: float = Field(default=30.0, ge=1.0, le=300.0)
    ai_total_deadline_seconds: float = Field(default=75.0, ge=2.0, le=600.0)
    ai_max_provider_attempts: int = Field(default=4, ge=1, le=20)
    ai_provider_cooldown_seconds: float = Field(default=60.0, ge=1.0, le=3600.0)
    ai_max_concurrent_requests: int = Field(default=8, ge=1, le=128)
    ai_live_requests_enabled: bool = False

    openrouter_api_key: SecretStr | None = None
    openrouter_model: str | None = None
    openrouter_model_default: str | None = None
    openrouter_base_url: str = "https://openrouter.ai/api/v1"
    openrouter_enabled: bool = True

    groq_api_key: SecretStr | None = None
    groq_model: str | None = None
    groq_model_default: str | None = None
    groq_base_url: str = "https://api.groq.com/openai/v1"
    groq_enabled: bool = True

    cerebras_api_key: SecretStr | None = None
    cerebras_model: str | None = None
    cerebras_model_default: str | None = None
    cerebras_base_url: str = "https://api.cerebras.ai/v1"
    cerebras_enabled: bool = True

    cloudflare_account_id: str | None = None
    cloudflare_api_token: SecretStr | None = None
    cloudflare_model: str | None = None
    cloudflare_ai_model_default: str | None = None
    cloudflare_base_url: str = "https://api.cloudflare.com/client/v4"
    cloudflare_enabled: bool = True

    # Optional Future Hosted GPU Endpoints (Disabled by Default)
    aws_gpu_enabled: bool = False
    aws_gpu_base_url: str | None = None
    aws_gpu_api_key: SecretStr | None = None
    aws_gpu_model: str | None = None

    azure_gpu_enabled: bool = False
    azure_gpu_base_url: str | None = None
    azure_gpu_api_key: SecretStr | None = None
    azure_gpu_model: str | None = None

    custom_hosted_ai_enabled: bool = False
    custom_hosted_ai_base_url: str | None = None
    custom_hosted_ai_api_key: SecretStr | None = None
    custom_hosted_ai_model: str | None = None

    gemini_api_key: SecretStr | None = None
    gemini_model_default: str | None = None
    ollama_base_url: str | None = None
    ollama_model_default: str | None = None

    # External ATS Validation
    ats_min_passing_score: int = Field(default=80, ge=1, le=100)
    ats_max_retry_attempts: int = Field(default=3, ge=0, le=10)
    ats_policy_mode: str = "strict_all_required"
    ats_provider_urls: str | None = None
    ats_provider_api_keys: SecretStr | None = None

    # Authorized Job Discovery Integrations
    telegram_bot_token: SecretStr | None = None
    telegram_channel_ids: str | None = None
    telegram_allowed_channel_ids: str | None = None
    adzuna_app_id: str | None = None
    adzuna_app_key: SecretStr | None = None
    whatsapp_access_token: SecretStr | None = None
    whatsapp_phone_number_id: str | None = None
    job_live_ingestion_enabled: bool = False
    job_url_fetch_enabled: bool = False
    job_ai_extraction_enabled: bool = False
    job_allowed_fetch_domains: str | None = None
    job_fetch_timeout_seconds: float = Field(default=15.0, ge=1.0, le=120.0)
    job_fetch_max_bytes: int = Field(default=2_097_152, ge=1024, le=20_971_520)

    # Secure Document Processing & Local OCR
    document_max_file_size_bytes: int = Field(default=15_728_640, ge=1024, le=104_857_600)
    document_max_pages: int = Field(default=30, ge=1, le=200)
    document_max_image_width: int = Field(default=10_000, ge=100, le=50_000)
    document_max_image_height: int = Field(default=10_000, ge=100, le=50_000)
    document_max_image_pixels: int = Field(default=40_000_000, ge=10_000, le=200_000_000)
    document_max_archive_uncompressed_bytes: int = Field(
        default=52_428_800, ge=1024, le=268_435_456
    )
    document_max_archive_ratio: int = Field(default=100, ge=5, le=500)
    document_max_archive_entries: int = Field(default=250, ge=5, le=5000)
    document_processing_timeout_seconds: float = Field(default=60.0, ge=1.0, le=600.0)
    document_ocr_enabled: bool = True
    document_ocr_workers: int = Field(default=2, ge=1, le=8)
    document_storage_provider: str = "temporary_local"
    document_encryption_key: SecretStr | None = None

    @field_validator(
        "database_url",
        "auth_jwt_secret",
        "smtp_password",
        "openrouter_api_key",
        "groq_api_key",
        "cerebras_api_key",
        "cloudflare_api_token",
        "aws_gpu_api_key",
        "azure_gpu_api_key",
        "custom_hosted_ai_api_key",
        "gemini_api_key",
        "ats_provider_api_keys",
        "telegram_bot_token",
        "adzuna_app_key",
        "whatsapp_access_token",
        "document_encryption_key",
        mode="before",
    )
    @classmethod
    def _empty_secret_to_none(cls, value: object) -> object:
        if isinstance(value, str) and value.strip() == "":
            return None
        return value

    @field_validator(
        "chroma_persist_directory",
        "smtp_host",
        "smtp_user",
        "email_from",
        "openrouter_model",
        "openrouter_model_default",
        "groq_model",
        "groq_model_default",
        "cerebras_model",
        "cerebras_model_default",
        "cloudflare_account_id",
        "cloudflare_model",
        "cloudflare_ai_model_default",
        "aws_gpu_base_url",
        "aws_gpu_model",
        "azure_gpu_base_url",
        "azure_gpu_model",
        "custom_hosted_ai_base_url",
        "custom_hosted_ai_model",
        "gemini_model_default",
        "ollama_base_url",
        "ollama_model_default",
        "ats_provider_urls",
        "telegram_channel_ids",
        "telegram_allowed_channel_ids",
        "adzuna_app_id",
        "whatsapp_phone_number_id",
        "job_allowed_fetch_domains",
        mode="before",
    )
    @classmethod
    def _empty_str_to_none(cls, value: object) -> object:
        if isinstance(value, str) and value.strip() == "":
            return None
        return value

    @property
    def telegram_allowlist(self) -> list[str]:
        raw = self.telegram_allowed_channel_ids or self.telegram_channel_ids or ""
        return [item.strip() for item in raw.split(",") if item.strip()]

    @property
    def job_fetch_domain_allowlist(self) -> list[str]:
        raw = self.job_allowed_fetch_domains or ""
        return [item.strip().lower() for item in raw.split(",") if item.strip()]

    @property
    def cors_origin_list(self) -> list[str]:
        origins = [item.strip() for item in self.cors_origins.split(",") if item.strip()]
        return origins or [self.frontend_url]

    @property
    def ai_provider_order(self) -> list[str]:
        return [
            item.strip().lower() for item in self.ai_provider_priority.split(",") if item.strip()
        ]

    @property
    def cyclic_provider_order(self) -> list[str]:
        return [
            item.strip().lower()
            for item in self.ai_provider_order_override.split(",")
            if item.strip()
        ]

    def resolve_provider_model(self, provider_name: str) -> str | None:
        """Resolve configured model identifier for the given provider name."""
        key = provider_name.strip().lower()
        mapping: dict[str, str | None] = {
            "openrouter": self.openrouter_model or self.openrouter_model_default,
            "groq": self.groq_model or self.groq_model_default,
            "cerebras": self.cerebras_model or self.cerebras_model_default,
            "cloudflare": self.cloudflare_model or self.cloudflare_ai_model_default,
            "aws_gpu": self.aws_gpu_model,
            "azure_gpu": self.azure_gpu_model,
            "custom_hosted": self.custom_hosted_ai_model,
        }
        return mapping.get(key)


@lru_cache
def get_settings() -> Settings:
    """Return cached application settings instance."""
    return Settings()
