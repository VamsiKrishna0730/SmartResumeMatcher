import pytest
from app.core.config import Settings


def test_settings_start_with_empty_credentials(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("DATABASE_URL", "")
    monkeypatch.setenv("OPENROUTER_API_KEY", "   ")
    monkeypatch.setenv("CORS_ORIGINS", "http://localhost:3000, https://mini.example.com")

    settings = Settings(_env_file=None)
    assert settings.database_url is None
    assert settings.openrouter_api_key is None
    assert settings.cors_origin_list == ["http://localhost:3000", "https://mini.example.com"]
    assert settings.ai_provider_order == [
        "openrouter",
        "groq",
        "cerebras",
        "cloudflare",
        "gemini",
        "ollama",
    ]


def test_settings_mask_secrets_in_repr() -> None:
    settings = Settings(
        _env_file=None,
        database_url="postgresql://secret-user:secret-pass@db.example/mini",
        auth_jwt_secret="super-secret-jwt-value",
    )
    rendered = repr(settings)
    assert "secret-pass" not in rendered
    assert "super-secret-jwt-value" not in rendered
