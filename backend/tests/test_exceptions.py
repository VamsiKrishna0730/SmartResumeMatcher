from app.core.exceptions import MiniAppError, register_exception_handlers
from app.core.middleware import RequestIDMiddleware
from fastapi import FastAPI
from fastapi.testclient import TestClient


def test_request_id_header_and_standard_404(client: TestClient) -> None:
    response = client.get("/api/v1/nonexistent-endpoint", headers={"X-Request-ID": "req-mini-123"})
    assert response.status_code == 404
    assert response.headers.get("X-Request-ID") == "req-mini-123"
    body = response.json()
    assert body["error"]["code"] == "http_404"
    assert body["error"]["request_id"] == "req-mini-123"


def test_cors_allows_configured_origin(client: TestClient) -> None:
    response = client.options(
        "/api/v1/health",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:3000"


def test_global_exception_handlers_hide_internal_traces() -> None:
    test_app = FastAPI()
    test_app.add_middleware(RequestIDMiddleware)
    register_exception_handlers(test_app)

    @test_app.get("/boom-domain")
    async def boom_domain() -> None:
        raise MiniAppError("Validation policy unmet.", code="policy_locked", status_code=403)

    @test_app.get("/boom-unexpected")
    async def boom_unexpected() -> None:
        raise RuntimeError("sensitive internal stack message")

    with TestClient(test_app, raise_server_exceptions=False) as tc:
        r1 = tc.get("/boom-domain")
        assert r1.status_code == 403
        assert r1.json()["error"]["code"] == "policy_locked"

        r2 = tc.get("/boom-unexpected")
        assert r2.status_code == 500
        assert r2.json()["error"]["code"] == "internal_server_error"
        assert "sensitive internal stack message" not in r2.text
