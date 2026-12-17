from __future__ import annotations

import asyncio
import json
from typing import Any

import httpx
import pytest
from app.ai.models import (
    AIMessage,
    AIRequest,
    AITaskType,
    FailureCategory,
    ProviderState,
)
from app.ai.resilience import RetryManager
from app.ai.router import CyclicAIRouter
from app.ai.tasks import SkillGapPayload
from app.core.config import Settings
from app.core.exceptions import MiniAppError


class FakeClock:
    def __init__(self, initial: float = 1000.0) -> None:
        self._now = initial

    def now(self) -> float:
        return self._now

    def advance(self, seconds: float) -> None:
        self._now += seconds


def _make_settings(**overrides: Any) -> Settings:
    defaults: dict[str, Any] = {
        "_env_file": None,
        "openrouter_api_key": "or-secret-test-key-1234",
        "openrouter_model": "meta-llama/llama-3.3-70b-instruct:free",
        "groq_api_key": "gsk_secret_test_key_5678",
        "groq_model": "llama-3.3-70b-versatile",
        "cerebras_api_key": "csk-secret-test-key-9012",
        "cerebras_model": "qwen-3.8-27b",
        "cloudflare_account_id": "cf-acct-001",
        "cloudflare_api_token": "cf_secret_test_token_3456",
        "cloudflare_model": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        "ai_provider_cooldown_seconds": 60.0,
        "ai_max_provider_attempts": 4,
        "ai_live_requests_enabled": False,
    }
    defaults.update(overrides)
    return Settings(**defaults)


def _openai_ok(
    content: str, model: str = "test-model", usage: dict[str, int] | None = None
) -> httpx.Response:
    return httpx.Response(
        200,
        json={
            "id": "cmp_1",
            "model": model,
            "choices": [
                {
                    "index": 0,
                    "message": {"role": "assistant", "content": content},
                    "finish_reason": "stop",
                }
            ],
            "usage": usage or {"prompt_tokens": 12, "completion_tokens": 8, "total_tokens": 20},
        },
    )


def _cloudflare_ok(content: str, *, include_usage: bool = False) -> httpx.Response:
    result: dict[str, Any] = {"response": content}
    if include_usage:
        result["usage"] = {"prompt_tokens": 15, "completion_tokens": 10, "total_tokens": 25}
    return httpx.Response(
        200, json={"success": True, "errors": [], "messages": [], "result": result}
    )


def _make_request(
    req_id: str = "req-1",
    *,
    require_json: bool = False,
    deadline_seconds: float | None = None,
    estimated_input_tokens: int = 0,
    content: str = "Summarize career skills.",
) -> AIRequest:
    return AIRequest(
        request_id=req_id,
        task_type=AITaskType.SKILL_EXTRACTION,
        messages=[AIMessage(role="user", content=content)],
        require_json=require_json,
        deadline_seconds=deadline_seconds,
        estimated_input_tokens=estimated_input_tokens,
    )


def _provider_from_url(url: str) -> str:
    if "openrouter.ai" in url:
        return "openrouter"
    if "api.groq.com" in url:
        return "groq"
    if "api.cerebras.ai" in url:
        return "cerebras"
    if "api.cloudflare.com" in url:
        return "cloudflare"
    return "unknown"


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


def _instant_retry() -> RetryManager:
    async def no_sleep(_seconds: float) -> None:
        return None

    return RetryManager(max_retries_per_provider=1, sleep_fn=no_sleep)


@pytest.mark.anyio
async def test_01_openrouter_successful_response() -> None:
    calls: list[str] = []

    async def handler(request: httpx.Request) -> httpx.Response:
        calls.append(_provider_from_url(str(request.url)))
        assert request.headers.get("HTTP-Referer") == "http://localhost:3000"
        assert request.headers.get("X-Title") == "MINI"
        return _openai_ok(
            '{"items":[{"skill":"Python"}]}', model="meta-llama/llama-3.3-70b-instruct:free"
        )

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    router = CyclicAIRouter(
        settings=_make_settings(), http_client=client, retry_manager=_instant_retry()
    )
    res = await router.execute(_make_request(require_json=True))

    assert res.provider_used == "openrouter"
    assert res.structured_data == {"items": [{"skill": "Python"}]}
    assert res.provider_switches == 0
    assert calls == ["openrouter"]
    await client.aclose()


@pytest.mark.anyio
async def test_02_to_05_full_cyclic_rotation_and_openrouter_recovery() -> None:
    clock = FakeClock(100.0)
    calls: list[str] = []
    mode = {"openrouter": "exhausted", "groq": "ok", "cerebras": "ok", "cloudflare": "ok"}

    async def handler(request: httpx.Request) -> httpx.Response:
        prov = _provider_from_url(str(request.url))
        calls.append(prov)
        st = mode[prov]
        if st == "exhausted":
            return httpx.Response(
                429,
                headers={"retry-after": "30"},
                json={"error": {"message": "Daily quota exceeded"}},
            )
        if prov == "cloudflare":
            return _cloudflare_ok('{"items":[{"source":"cloudflare"}]}')
        return _openai_ok(json.dumps({"items": [{"source": prov}]}), model=f"{prov}-model")

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    router = CyclicAIRouter(
        settings=_make_settings(),
        http_client=client,
        clock=clock,
        retry_manager=_instant_retry(),
    )

    # 2. OpenRouter exhausted -> switches to Groq
    r1 = await router.execute(_make_request("r1", require_json=True))
    assert r1.provider_used == "groq"
    assert r1.provider_switches == 1

    # Sticky working provider (Groq) serves while healthy
    r1b = await router.execute(_make_request("r1b", require_json=True))
    assert r1b.provider_used == "groq"
    assert r1b.provider_switches == 0

    # 3. Groq exhausted -> switches to Cerebras
    mode["groq"] = "exhausted"
    r2 = await router.execute(_make_request("r2", require_json=True))
    assert r2.provider_used == "cerebras"

    # 4. Cerebras exhausted -> switches to Cloudflare
    mode["cerebras"] = "exhausted"
    r3 = await router.execute(_make_request("r3", require_json=True))
    assert r3.provider_used == "cloudflare"

    # 5. Cooldown elapsed on OpenRouter; Cloudflare fails -> cycles back to recovered OpenRouter
    clock.advance(35.0)
    mode["openrouter"] = "ok"
    mode["cloudflare"] = "exhausted"
    r4 = await router.execute(_make_request("r4", require_json=True))
    assert r4.provider_used == "openrouter"
    snaps = {s.name: s for s in router.get_health_snapshots()}
    assert snaps["openrouter"].state == ProviderState.AVAILABLE
    assert snaps["cloudflare"].state == ProviderState.QUOTA_EXHAUSTED
    await client.aclose()


@pytest.mark.anyio
async def test_06_and_07_multiple_unavailable_and_all_exhausted() -> None:
    clock = FakeClock(500.0)

    async def handler(request: httpx.Request) -> httpx.Response:
        prov = _provider_from_url(str(request.url))
        if prov in ("openrouter", "groq", "cerebras"):
            return httpx.Response(503, text="Upstream temporarily unavailable")
        return _cloudflare_ok("Cloudflare handled it")

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    router = CyclicAIRouter(
        settings=_make_settings(),
        http_client=client,
        clock=clock,
        retry_manager=_instant_retry(),
    )

    # 6. Multiple unavailable providers -> reaches Cloudflare
    r = await router.execute(_make_request("r-cf"))
    assert r.provider_used == "cloudflare"
    assert r.provider_switches == 3

    # 7. Now exhaust Cloudflare too -> all providers unavailable raises clear 503 error
    async def all_fail_handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(429, headers={"retry-after": "120"}, json={"error": "rate limit"})

    client2 = httpx.AsyncClient(transport=httpx.MockTransport(all_fail_handler))
    router2 = CyclicAIRouter(
        settings=_make_settings(),
        http_client=client2,
        clock=clock,
        retry_manager=_instant_retry(),
    )
    with pytest.raises(MiniAppError) as exc_info:
        await router2.execute(_make_request("r-all-fail"))
    assert exc_info.value.status_code == 503
    assert exc_info.value.code == "ai_providers_unavailable"
    await client.aclose()
    await client2.aclose()


@pytest.mark.anyio
async def test_08_and_09_cooldown_recovery_and_retry_after_respected() -> None:
    clock = FakeClock(1000.0)
    or_calls = 0

    async def handler(request: httpx.Request) -> httpx.Response:
        nonlocal or_calls
        prov = _provider_from_url(str(request.url))
        if prov == "openrouter":
            or_calls += 1
            if or_calls == 1:
                return httpx.Response(
                    429, headers={"retry-after": "45"}, json={"error": "slow down"}
                )
            return _openai_ok("OpenRouter recovered")
        return _openai_ok("Groq backup")

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    router = CyclicAIRouter(
        settings=_make_settings(),
        http_client=client,
        clock=clock,
        retry_manager=_instant_retry(),
    )

    first = await router.execute(_make_request("r1"))
    assert first.provider_used == "groq"
    assert or_calls == 1

    # Before 45s passes, OpenRouter stays RATE_LIMITED and is NOT called again
    clock.advance(20.0)
    snaps = {s.name: s for s in router.get_health_snapshots()}
    assert snaps["openrouter"].state == ProviderState.RATE_LIMITED
    assert pytest.approx(snaps["openrouter"].cooldown_remaining_seconds, rel=0.05) == 25.0

    second = await router.execute(_make_request("r2"))
    assert second.provider_used == "groq"
    assert or_calls == 1

    # After 45s passes, OpenRouter enters RECOVERING and becomes eligible again
    clock.advance(30.0)
    snaps_after = {s.name: s for s in router.get_health_snapshots()}
    assert snaps_after["openrouter"].state == ProviderState.RECOVERING
    assert router.health_manager.is_eligible("openrouter") is True
    await client.aclose()


@pytest.mark.anyio
async def test_10_and_11_invalid_credentials_and_invalid_model_not_retried() -> None:
    calls: dict[str, int] = {"openrouter": 0, "groq": 0, "cerebras": 0}

    async def handler(request: httpx.Request) -> httpx.Response:
        prov = _provider_from_url(str(request.url))
        calls[prov] = calls.get(prov, 0) + 1
        if prov == "openrouter":
            return httpx.Response(401, json={"error": "Invalid API key sk-or-v1-secret1234567"})
        if prov == "groq":
            return httpx.Response(404, json={"error": "model_not_found: invalid-model-name"})
        return _openai_ok("Cerebras succeeded")

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    router = CyclicAIRouter(
        settings=_make_settings(groq_model="invalid-model-name"),
        http_client=client,
        retry_manager=_instant_retry(),
    )

    res = await router.execute(_make_request("r-auth-model"))
    assert res.provider_used == "cerebras"
    assert calls["openrouter"] == 1  # Never retried invalid credentials
    assert calls["groq"] == 1  # Never retried invalid model
    snaps = {s.name: s for s in router.get_health_snapshots()}
    assert snaps["openrouter"].state == ProviderState.AUTHENTICATION_FAILED
    assert snaps["groq"].state == ProviderState.UNHEALTHY
    assert snaps["groq"].last_failure_category == FailureCategory.INVALID_MODEL
    await client.aclose()


@pytest.mark.anyio
async def test_12_to_15_timeout_server_error_invalid_json_and_empty_response() -> None:
    or_attempts = 0
    groq_attempts = 0
    cer_attempts = 0

    async def handler(request: httpx.Request) -> httpx.Response:
        nonlocal or_attempts, groq_attempts, cer_attempts
        prov = _provider_from_url(str(request.url))
        if prov == "openrouter":
            or_attempts += 1
            raise httpx.ReadTimeout("Simulated read timeout")
        if prov == "groq":
            groq_attempts += 1
            return _openai_ok("not valid json {{{ at all")
        if prov == "cerebras":
            cer_attempts += 1
            return _openai_ok("   ")
        return _cloudflare_ok('{"items": [{"verified": "ok"}]}')

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    router = CyclicAIRouter(
        settings=_make_settings(),
        http_client=client,
        retry_manager=_instant_retry(),
    )

    res = await router.execute(_make_request("r-failover-chain", require_json=True))
    assert res.provider_used == "cloudflare"
    assert res.structured_data == {"items": [{"verified": "ok"}]}
    assert or_attempts == 2  # initial + 1 bounded retry
    assert groq_attempts == 2
    assert cer_attempts == 2
    await client.aclose()


@pytest.mark.anyio
async def test_16_structured_schema_validation_enforced() -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        prov = _provider_from_url(str(request.url))
        if prov == "openrouter":
            # Missing required 'explanation_summary' field for SkillGapPayload
            return _openai_ok('{"matching_skills":["Python"]}')
        return _openai_ok(
            json.dumps(
                {
                    "matching_skills": ["Python", "FastAPI"],
                    "missing_skills": ["Kubernetes"],
                    "needs_clarification": [],
                    "explanation_summary": "Strong backend match.",
                    "is_career_match_only": True,
                }
            )
        )

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    router = CyclicAIRouter(
        settings=_make_settings(),
        http_client=client,
        retry_manager=_instant_retry(),
    )

    req = AIRequest(
        request_id="req-schema",
        task_type=AITaskType.JOB_MATCH_EXPLANATION,
        messages=[AIMessage(role="user", content="Compare JD vs profile")],
        require_json=True,
    )
    res = await router.execute(req, response_model=SkillGapPayload)
    assert res.provider_used == "groq"
    assert res.structured_data is not None
    assert res.structured_data["explanation_summary"] == "Strong backend match."
    await client.aclose()


@pytest.mark.anyio
async def test_17_and_18_concurrent_requests_and_bounded_retries() -> None:
    async def handler(request: httpx.Request) -> httpx.Response:
        prov = _provider_from_url(str(request.url))
        if prov == "openrouter":
            await asyncio.sleep(0.01)
            return httpx.Response(429, headers={"retry-after": "60"}, json={"error": "rate limit"})
        await asyncio.sleep(0.01)
        return _openai_ok("Concurrent OK", model="groq-concurrent")

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    router = CyclicAIRouter(
        settings=_make_settings(ai_max_provider_attempts=3),
        http_client=client,
        retry_manager=_instant_retry(),
    )

    results = await asyncio.gather(*[router.execute(_make_request(f"conc-{i}")) for i in range(6)])
    assert all(r.provider_used == "groq" for r in results)
    # Pointer moved cleanly to Groq (not skipped over Groq due to race!)
    assert router.provider_order[router._active_index] == "groq"
    usage = await router.get_usage_snapshot()
    assert usage.total_requests_succeeded == 6
    await client.aclose()


@pytest.mark.anyio
async def test_22_request_cancellation_propagates_cleanly() -> None:
    started = asyncio.Event()

    async def slow_handler(_request: httpx.Request) -> httpx.Response:
        started.set()
        await asyncio.sleep(5.0)
        return _openai_ok("never")

    client = httpx.AsyncClient(transport=httpx.MockTransport(slow_handler))
    router = CyclicAIRouter(
        settings=_make_settings(), http_client=client, retry_manager=_instant_retry()
    )

    task = asyncio.create_task(router.execute(_make_request("r-cancel")))
    await started.wait()
    task.cancel()
    with pytest.raises(asyncio.CancelledError):
        await task

    snaps = {s.name: s for s in router.get_health_snapshots()}
    assert snaps["openrouter"].state == ProviderState.AVAILABLE
    await client.aclose()


@pytest.mark.anyio
async def test_23_to_25_context_window_disabled_provider_and_deadline_enforcement() -> None:
    calls: list[str] = []

    async def handler(request: httpx.Request) -> httpx.Response:
        prov = _provider_from_url(str(request.url))
        calls.append(prov)
        return _openai_ok("ok")

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))

    # 24. Disabled OpenRouter is cleanly skipped -> starts with Groq
    settings_disabled = _make_settings(openrouter_enabled=False)
    router = CyclicAIRouter(
        settings=settings_disabled, http_client=client, retry_manager=_instant_retry()
    )
    r = await router.execute(_make_request("r-disabled"))
    assert r.provider_used == "groq"
    assert "openrouter" not in calls
    assert {s.name: s for s in router.get_health_snapshots()}[
        "openrouter"
    ].state == ProviderState.DISABLED

    # 23. Context length exceeded across all providers raises 422 context_length_exceeded cleanly
    with pytest.raises(MiniAppError) as ctx_exc:
        await router.execute(_make_request("r-ctx", estimated_input_tokens=500000))
    assert ctx_exc.value.status_code == 422
    assert ctx_exc.value.code == "context_length_exceeded"

    # 25. Overall request deadline enforcement stops retries/failover with 504
    clock = FakeClock(2000.0)

    async def clock_advancing_handler(_request: httpx.Request) -> httpx.Response:
        clock.advance(2.0)
        return httpx.Response(503, text="slow failure")

    client_dl = httpx.AsyncClient(transport=httpx.MockTransport(clock_advancing_handler))
    router_dl = CyclicAIRouter(
        settings=_make_settings(),
        http_client=client_dl,
        clock=clock,
        retry_manager=_instant_retry(),
    )
    with pytest.raises(MiniAppError) as dl_exc:
        await router_dl.execute(_make_request("r-deadline", deadline_seconds=1.5))
    assert dl_exc.value.status_code == 504
    assert dl_exc.value.code == "ai_request_deadline_exceeded"
    await client.aclose()
    await client_dl.aclose()


@pytest.mark.anyio
async def test_content_policy_block_never_rotates_providers() -> None:
    calls: list[str] = []

    async def handler(request: httpx.Request) -> httpx.Response:
        calls.append(_provider_from_url(str(request.url)))
        return httpx.Response(400, json={"error": "Rejected due to content policy safety rule."})

    client = httpx.AsyncClient(transport=httpx.MockTransport(handler))
    router = CyclicAIRouter(
        settings=_make_settings(), http_client=client, retry_manager=_instant_retry()
    )
    with pytest.raises(MiniAppError) as exc_info:
        await router.execute(_make_request("r-policy"))
    assert exc_info.value.status_code == 422
    assert exc_info.value.code == "content_policy_blocked"
    assert calls == ["openrouter"]  # Did NOT rotate to Groq/Cerebras/Cloudflare
    await client.aclose()
