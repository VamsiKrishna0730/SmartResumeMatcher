import pytest
from app.core.config import get_settings
from app.main import create_app
from fastapi.testclient import TestClient


def test_root_and_v1_health_without_credentials(client: TestClient) -> None:
    for path in ("/health", "/api/v1/health"):
        response = client.get(path)
        assert response.status_code == 200
        body = response.json()
        assert body["status"] == "ok"
        assert body["service"] == "MINI"
        assert body["services"]["api"]["status"] == "healthy"
        assert body["services"]["database"]["status"] == "unconfigured"
        assert body["services"]["chromadb"]["status"] == "unconfigured"
        assert body["services"]["ats_providers"]["status"] == "unconfigured"
        for provider_info in body["ai_providers"].values():
            assert provider_info["status"] == "unconfigured"
            assert provider_info["checked"] is False


def test_health_reports_configured_and_unavailable_accurately(
    monkeypatch: pytest.MonkeyPatch, tmp_path
) -> None:
    monkeypatch.setenv("DATABASE_URL", "postgresql://user:pass@localhost:5432/mini")
    monkeypatch.setenv("OPENROUTER_API_KEY", "or-test-placeholder")
    monkeypatch.setenv("CHROMA_PERSIST_DIRECTORY", str(tmp_path / "missing_chroma_dir"))
    get_settings.cache_clear()

    app = create_app()
    with TestClient(app) as test_client:
        response = test_client.get("/api/v1/health")
        assert response.status_code == 200
        body = response.json()
        assert body["services"]["database"]["status"] == "configured"
        assert body["services"]["database"]["checked"] is False
        assert body["services"]["chromadb"]["status"] == "unavailable"
        assert body["ai_providers"]["openrouter"]["status"] == "configured"
        assert body["ai_providers"]["groq"]["status"] == "unconfigured"
    get_settings.cache_clear()
