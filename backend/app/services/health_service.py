from datetime import UTC, datetime
from pathlib import Path

from app.core.config import Settings
from app.core.logging import request_id_ctx
from app.schemas.health import ComponentHealth, HealthResponse


def _has_secret(value: object) -> bool:
    if value is None:
        return False
    secret_getter = getattr(value, "get_secret_value", None)
    if callable(secret_getter):
        return bool(str(secret_getter()).strip())
    return bool(str(value).strip())


def evaluate_ai_providers(settings: Settings) -> dict[str, ComponentHealth]:
    """Report configuration status for each AI provider without making live network calls."""
    checks: dict[str, tuple[bool, str]] = {
        "openrouter": (
            _has_secret(settings.openrouter_api_key),
            "OPENROUTER_API_KEY configured."
            if _has_secret(settings.openrouter_api_key)
            else "OPENROUTER_API_KEY not configured.",
        ),
        "groq": (
            _has_secret(settings.groq_api_key),
            "GROQ_API_KEY configured."
            if _has_secret(settings.groq_api_key)
            else "GROQ_API_KEY not configured.",
        ),
        "cerebras": (
            _has_secret(settings.cerebras_api_key),
            "CEREBRAS_API_KEY configured."
            if _has_secret(settings.cerebras_api_key)
            else "CEREBRAS_API_KEY not configured.",
        ),
        "cloudflare": (
            bool(settings.cloudflare_account_id and _has_secret(settings.cloudflare_api_token)),
            "Cloudflare Workers AI credentials configured."
            if (settings.cloudflare_account_id and _has_secret(settings.cloudflare_api_token))
            else "Cloudflare Workers AI credentials not configured.",
        ),
        "gemini": (
            _has_secret(settings.gemini_api_key),
            "GEMINI_API_KEY configured."
            if _has_secret(settings.gemini_api_key)
            else "GEMINI_API_KEY not configured.",
        ),
        "ollama": (
            bool(settings.ollama_base_url),
            "OLLAMA_BASE_URL configured."
            if settings.ollama_base_url
            else "OLLAMA_BASE_URL not configured.",
        ),
    }

    ordered: dict[str, ComponentHealth] = {}
    for name in settings.ai_provider_order:
        if name in checks:
            is_configured, detail = checks[name]
            ordered[name] = ComponentHealth(
                status="configured" if is_configured else "unconfigured",
                checked=False,
                detail=detail,
            )

    for name, (is_configured, detail) in checks.items():
        if name not in ordered:
            ordered[name] = ComponentHealth(
                status="configured" if is_configured else "unconfigured",
                checked=False,
                detail=detail,
            )

    return ordered


def build_health_report(settings: Settings) -> HealthResponse:
    """Assemble honest, probe-accurate service status without faking connectivity."""
    db_configured = _has_secret(settings.database_url)
    chroma_path = settings.chroma_persist_directory
    chroma_exists = bool(chroma_path and Path(chroma_path).exists())

    if not chroma_path:
        chroma_health = ComponentHealth(
            status="unconfigured",
            checked=False,
            detail="CHROMA_PERSIST_DIRECTORY is not configured.",
        )
    elif chroma_exists:
        chroma_health = ComponentHealth(
            status="configured",
            checked=True,
            detail="ChromaDB storage path is configured and reachable locally.",
        )
    else:
        chroma_health = ComponentHealth(
            status="unavailable",
            checked=True,
            detail="CHROMA_PERSIST_DIRECTORY is set but directory does not exist yet.",
        )

    services: dict[str, ComponentHealth] = {
        "api": ComponentHealth(
            status="healthy",
            checked=True,
            detail="FastAPI runtime is operational.",
        ),
        "database": ComponentHealth(
            status="configured" if db_configured else "unconfigured",
            checked=False,
            detail=(
                "DATABASE_URL is configured (live connection test deferred)."
                if db_configured
                else "DATABASE_URL is not configured."
            ),
        ),
        "chromadb": chroma_health,
        "auth": ComponentHealth(
            status="configured" if _has_secret(settings.auth_jwt_secret) else "unconfigured",
            checked=False,
            detail=(
                "AUTH_JWT_SECRET is configured."
                if _has_secret(settings.auth_jwt_secret)
                else "AUTH_JWT_SECRET is not configured."
            ),
        ),
        "email_otp": ComponentHealth(
            status="configured" if settings.smtp_host else "unconfigured",
            checked=False,
            detail=(
                "SMTP delivery is configured."
                if settings.smtp_host
                else "SMTP settings are not configured."
            ),
        ),
        "ats_providers": ComponentHealth(
            status="configured" if settings.ats_provider_urls else "unconfigured",
            checked=False,
            detail=(
                "External ATS provider endpoints are configured."
                if settings.ats_provider_urls
                else "ATS_PROVIDER_URLS is not configured."
            ),
        ),
        "telegram": ComponentHealth(
            status="configured" if _has_secret(settings.telegram_bot_token) else "unconfigured",
            checked=False,
            detail=(
                "TELEGRAM_BOT_TOKEN is configured."
                if _has_secret(settings.telegram_bot_token)
                else "TELEGRAM_BOT_TOKEN is not configured."
            ),
        ),
    }

    return HealthResponse(
        status="ok",
        service=settings.app_name,
        environment=settings.app_env,
        version="0.1.0",
        timestamp=datetime.now(UTC).isoformat(),
        request_id=request_id_ctx.get(),
        services=services,
        ai_providers=evaluate_ai_providers(settings),
    )
