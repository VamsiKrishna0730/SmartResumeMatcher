import os
from collections.abc import Generator

import pytest
from app.core.config import get_settings
from app.main import create_app
from fastapi.testclient import TestClient


@pytest.fixture
def client(monkeypatch: pytest.MonkeyPatch) -> Generator[TestClient, None, None]:
    """Provide an isolated TestClient with cleared optional external credentials."""
    for env_key in (
        "DATABASE_URL",
        "CHROMA_PERSIST_DIRECTORY",
        "AUTH_JWT_SECRET",
        "SMTP_HOST",
        "OPENROUTER_API_KEY",
        "GROQ_API_KEY",
        "CEREBRAS_API_KEY",
        "CLOUDFLARE_ACCOUNT_ID",
        "CLOUDFLARE_API_TOKEN",
        "GEMINI_API_KEY",
        "OLLAMA_BASE_URL",
        "ATS_PROVIDER_URLS",
        "TELEGRAM_BOT_TOKEN",
    ):
        monkeypatch.delenv(env_key, raising=False)

    monkeypatch.setenv("APP_ENV", "test")
    get_settings.cache_clear()
    app = create_app()
    with TestClient(app, raise_server_exceptions=False) as test_client:
        yield test_client
    get_settings.cache_clear()
    os.environ.pop("APP_ENV", None)
