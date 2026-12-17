from __future__ import annotations

import asyncio
import logging
import time
from dataclasses import dataclass
from typing import Any, Literal, Protocol

import httpx
from pydantic import BaseModel

from app.ai.adapters import AIProviderRegistry, BaseAIProviderAdapter
from app.ai.models import (
    AIMessage,
    AIRouteResponse,
    AIUsageMetrics,
    FailureCategory,
    ProviderAttemptRecord,
    ProviderCallResult,
    ProviderState,
    ProviderTelemetrySnapshot,
)
from app.ai.resilience import (
    CircuitBreakerManager,
    Clock,
    ProviderAvailabilityManager,
    ProviderHealthManager,
    RateLimitManager,
    RetryManager,
    SystemClock,
    TimeoutManager,
)
from app.ai.security import collect_secret_values, ensure_candidate_consent, redact_secrets
from app.ai.tasks import get_task_definition
from app.ai.usage import TokenUsageManager, UsageSnapshot
from app.ai.validation import StructuredResponseValidator, StructuredValidationError
from app.core.config import Settings, get_settings
from app.core.exceptions import MiniAppError

logger = logging.getLogger("mini.ai.router")

TaskComplexity = Literal["light", "standard", "complex"]


@dataclass(frozen=True)
class AIProviderStatus:
    """Runtime status snapshot compatible with foundation AI router consumers."""

    name: str
    configured: bool
    healthy: bool


class AIProviderClient(Protocol):
    """Protocol implemented by all runtime AI provider adapters."""

    name: str

    def is_configured(self) -> bool: ...


class MultiProviderAIRouter:
    """Foundation order descriptor retained for backward compatibility."""

    def __init__(self, provider_order: list[str]) -> None:
        self.provider_order = provider_order

    def describe_order(self) -> list[str]:
        return list(self.provider_order)


def _estimate_request_tokens(request: AIRequestLike) -> int:
    if request.estimated_input_tokens > 0:
        return request.estimated_input_tokens
    total_chars = sum(len(m.content) for m in request.messages)
    return max(1, (total_chars + 3) // 4)


class AIRequestLike(Protocol):
    messages: list[AIMessage]
    estimated_input_tokens: int


class CyclicAIRouter:
    """Asynchronous, database-independent, multi-provider cyclic failover AI engine."""

    def __init__(
        self,
        *,
        settings: Settings | None = None,
        registry: AIProviderRegistry | None = None,
        http_client: httpx.AsyncClient | None = None,
        clock: Clock | None = None,
        health_manager: ProviderHealthManager | None = None,
        usage_manager: TokenUsageManager | None = None,
        retry_manager: RetryManager | None = None,
        validator: StructuredResponseValidator | None = None,
        max_provider_attempts: int | None = None,
        live_requests_enabled: bool | None = None,
    ) -> None:
        self.settings = settings or get_settings()
        self.registry = registry or AIProviderRegistry.from_settings(self.settings)
        self.clock = clock or SystemClock()

        rate_limit_manager = RateLimitManager(
            default_cooldown_seconds=self.settings.ai_provider_cooldown_seconds
        )
        circuit_breaker = CircuitBreakerManager(failure_threshold=1)
        self.health_manager = health_manager or ProviderHealthManager(
            clock=self.clock,
            rate_limit_manager=rate_limit_manager,
            circuit_breaker=circuit_breaker,
        )

        # Register adapters present in registry
        for adapter in self.registry.all_adapters():
            if self.health_manager.get_record(adapter.name) is None:
                self.health_manager.register(
                    adapter.config,
                    configured=adapter.is_configured(),
                )

        # Restrict cyclic routing strictly to registered active providers in order
        configured_order = [
            name
            for name in self.settings.cyclic_provider_order
            if self.registry.get(name) is not None
        ]
        self.provider_order = configured_order or ["openrouter", "groq", "cerebras", "cloudflare"]
        self.availability_manager = ProviderAvailabilityManager(
            self.health_manager,
            self.provider_order,
        )
        self.usage_manager = usage_manager or TokenUsageManager()
        self.retry_manager = retry_manager or RetryManager(max_retries_per_provider=1)
        self.timeout_manager = TimeoutManager(
            clock=self.clock,
            default_deadline_seconds=self.settings.ai_total_deadline_seconds,
        )
        self.validator = validator or StructuredResponseValidator()
        self.max_provider_attempts = max(
            1,
            max_provider_attempts or self.settings.ai_max_provider_attempts,
        )

        self._owns_client = http_client is None
        self._http_client = http_client or httpx.AsyncClient()
        self._is_mock_transport = isinstance(
            getattr(self._http_client, "_transport", None), httpx.MockTransport
        )
        self._live_requests_enabled = (
            self.settings.ai_live_requests_enabled
            if live_requests_enabled is None
            else live_requests_enabled
        )

        self._known_secrets = tuple(
            collect_secret_values(
                adapter.config.api_key for adapter in self.registry.all_adapters()
            )
        )
        self._active_index = 0
        self._pointer_lock = asyncio.Lock()
        self._concurrency_semaphore = asyncio.Semaphore(self.settings.ai_max_concurrent_requests)

    async def aclose(self) -> None:
        if self._owns_client:
            await self._http_client.aclose()

    def _prepare_request(self, request: Any) -> Any:
        task_def = get_task_definition(request.task_type)
        has_system = any(m.role == "system" for m in request.messages)
        messages = list(request.messages)
        if not has_system and task_def.system_instruction:
            messages.insert(0, AIMessage(role="system", content=task_def.system_instruction))
        return request.model_copy(
            update={
                "messages": messages,
                "max_tokens": request.max_tokens or task_def.max_tokens,
                "temperature": (
                    task_def.temperature if request.temperature is None else request.temperature
                ),
            }
        )

    def _effective_live_allowed(self, request: Any) -> bool:
        if self._is_mock_transport:
            return True
        if request.allow_live_override is not None:
            return bool(request.allow_live_override)
        return self._live_requests_enabled

    async def _advance_pointer_from(self, provider_name: str) -> None:
        if provider_name not in self.provider_order:
            return
        async with self._pointer_lock:
            current = self.provider_order[self._active_index % len(self.provider_order)]
            if current == provider_name:
                self._active_index = (self._active_index + 1) % len(self.provider_order)

    async def _pin_pointer_to(self, provider_name: str) -> None:
        if provider_name in self.provider_order:
            async with self._pointer_lock:
                self._active_index = self.provider_order.index(provider_name)

    def _build_unavailable_error(
        self,
        *,
        attempts: list[ProviderAttemptRecord],
        context_exceeded: bool = False,
        deadline_exceeded: bool = False,
    ) -> MiniAppError:
        if deadline_exceeded:
            return MiniAppError(
                message="AI orchestration exceeded the overall request deadline before completing.",
                code="ai_request_deadline_exceeded",
                status_code=504,
                details=[a.model_dump() for a in attempts],
            )
        if context_exceeded:
            return MiniAppError(
                message="Input exceeds maximum supported context window across eligible providers.",
                code="context_length_exceeded",
                status_code=422,
                details=[a.model_dump() for a in attempts],
            )

        snapshots = [
            {
                "provider": snap.name,
                "state": snap.state.value,
                "cooldown_remaining_seconds": snap.cooldown_remaining_seconds,
            }
            for snap in self.get_health_snapshots()
            if snap.name in self.provider_order
        ]
        if not self.availability_manager.any_configured():
            return MiniAppError(
                message=(
                    "No AI providers are currently configured. Supply backend API credentials for "
                    "OpenRouter, Groq, Cerebras, or Cloudflare Workers AI."
                ),
                code="ai_providers_unconfigured",
                status_code=503,
                details=snapshots,
            )

        return MiniAppError(
            message=(
                "All configured AI providers are temporarily unavailable, rate-limited, or in "
                "cooldown. Please retry after cooldown recovery."
            ),
            code="ai_providers_unavailable",
            status_code=503,
            details=snapshots,
        )

    async def execute(
        self,
        request: Any,
        *,
        response_model: type[BaseModel] | None = None,
    ) -> AIRouteResponse:
        """Route an AI request cyclically with validation, resilience, and token accounting."""
        ensure_candidate_consent(request)
        prepared = self._prepare_request(request)

        if not self.availability_manager.any_configured():
            raise self._build_unavailable_error(attempts=[])

        if not self._effective_live_allowed(prepared):
            raise MiniAppError(
                message=(
                    "Live external AI requests are disabled (AI_LIVE_REQUESTS_ENABLED=false). "
                    "Enable explicitly or use mocked transport for tests."
                ),
                code="ai_live_requests_disabled",
                status_code=503,
            )

        async with self._concurrency_semaphore:
            return await self._execute_locked(prepared, response_model=response_model)

    async def _execute_locked(
        self,
        prepared: Any,
        *,
        response_model: type[BaseModel] | None = None,
    ) -> AIRouteResponse:
        started_wall = time.perf_counter()
        deadline_epoch = self.timeout_manager.start_deadline(prepared.deadline_seconds)

        async with self._pointer_lock:
            start_idx = self._active_index
        candidates = self.availability_manager.cyclic_candidates(start_idx)
        if not candidates:
            raise self._build_unavailable_error(attempts=[])

        estimated_input = _estimate_request_tokens(prepared)
        attempts: list[ProviderAttemptRecord] = []
        provider_switches = 0
        total_retries = 0
        saw_context_exceeded = False
        providers_tried = 0

        for candidate_idx, provider_name in enumerate(candidates):
            if providers_tried >= self.max_provider_attempts:
                break

            remaining_deadline = self.timeout_manager.remaining(deadline_epoch)
            if remaining_deadline <= 0.05:
                raise self._build_unavailable_error(attempts=attempts, deadline_exceeded=True)

            adapter: BaseAIProviderAdapter | None = self.registry.get(provider_name)
            if adapter is None:
                continue

            if estimated_input > adapter.config.capabilities.context_window:
                saw_context_exceeded = True
                attempts.append(
                    ProviderAttemptRecord(
                        provider=provider_name,
                        model=adapter.config.model or "",
                        attempt_number=len(attempts) + 1,
                        success=False,
                        failure_category=FailureCategory.CONTEXT_LENGTH_EXCEEDED,
                        error_detail=(
                            f"Estimated input ({estimated_input} tokens) exceeds provider context "
                            f"window ({adapter.config.capabilities.context_window})."
                        ),
                    )
                )
                continue

            providers_tried += 1
            if candidate_idx > 0:
                provider_switches += 1

            retries_here = 0
            while True:
                remaining_deadline = self.timeout_manager.remaining(deadline_epoch)
                if remaining_deadline <= 0.05:
                    raise self._build_unavailable_error(attempts=attempts, deadline_exceeded=True)

                attempt_timeout = self.timeout_manager.effective_attempt_timeout(
                    adapter.config.timeout_seconds,
                    deadline_epoch,
                )

                try:
                    result = await asyncio.wait_for(
                        adapter.invoke(
                            prepared,
                            self._http_client,
                            timeout_seconds=attempt_timeout,
                        ),
                        timeout=attempt_timeout + 0.05,
                    )
                except TimeoutError:
                    result = ProviderCallResult(
                        provider=provider_name,
                        model=adapter.config.model or "",
                        success=False,
                        failure_category=FailureCategory.TIMEOUT,
                        error_message="Provider attempt exceeded bounded request deadline.",
                        latency_ms=round(attempt_timeout * 1000, 2),
                    )

                structured_data: dict[str, Any] | list[Any] | None = None
                if result.success and (
                    response_model is not None or prepared.require_json or prepared.response_schema
                ):
                    try:
                        if response_model is not None:
                            validated = self.validator.validate_model(
                                result.raw_text, response_model
                            )
                            structured_data = validated.model_dump()
                        else:
                            structured_data = self.validator.parse_json(result.raw_text)
                    except StructuredValidationError as val_exc:
                        fail_cat = (
                            FailureCategory.EMPTY_RESPONSE
                            if val_exc.reason == "empty_response"
                            else FailureCategory.INVALID_JSON
                        )
                        result = ProviderCallResult(
                            provider=result.provider,
                            model=result.model,
                            success=False,
                            failure_category=fail_cat,
                            http_status=result.http_status,
                            error_message=redact_secrets(
                                val_exc.message, self._known_secrets, redact_pii=True
                            ),
                            latency_ms=result.latency_ms,
                        )

                if result.success:
                    await self.health_manager.mark_success(provider_name)
                    await self._pin_pointer_to(provider_name)
                    attempts.append(
                        ProviderAttemptRecord(
                            provider=provider_name,
                            model=result.model,
                            attempt_number=len(attempts) + 1,
                            success=True,
                            http_status=result.http_status,
                            latency_ms=result.latency_ms,
                        )
                    )
                    total_elapsed = round((time.perf_counter() - started_wall) * 1000, 2)
                    await self.usage_manager.record_success(
                        request_id=prepared.request_id,
                        provider=provider_name,
                        model=result.model,
                        task_type=prepared.task_type.value,
                        usage=result.usage,
                        duration_ms=total_elapsed,
                        retry_attempts=total_retries,
                        provider_switches=provider_switches,
                    )
                    return AIRouteResponse(
                        request_id=prepared.request_id,
                        task_type=prepared.task_type,
                        provider_used=provider_name,
                        model_used=result.model,
                        raw_text=result.raw_text,
                        structured_data=structured_data,
                        usage=result.usage,
                        latency_ms=total_elapsed,
                        provider_switches=provider_switches,
                        retry_attempts=total_retries,
                        attempts=attempts,
                    )

                # Never rotate around provider safety / content moderation refusals
                if result.failure_category == FailureCategory.CONTENT_POLICY_BLOCKED:
                    await self.usage_manager.record_attempt_failure(
                        provider=provider_name,
                        model=result.model,
                        duration_ms=result.latency_ms,
                        failure_category=result.failure_category,
                    )
                    raise MiniAppError(
                        message="Request blocked by provider safety or content policy.",
                        code="content_policy_blocked",
                        status_code=422,
                    )

                if result.failure_category == FailureCategory.CONTEXT_LENGTH_EXCEEDED:
                    saw_context_exceeded = True

                attempts.append(
                    ProviderAttemptRecord(
                        provider=provider_name,
                        model=result.model,
                        attempt_number=len(attempts) + 1,
                        success=False,
                        failure_category=result.failure_category,
                        http_status=result.http_status,
                        latency_ms=result.latency_ms,
                        retry_after_seconds=result.retry_after_seconds,
                        error_detail=result.error_message,
                    )
                )

                should_retry_here = self.retry_manager.should_retry_same_provider(
                    failure_category=result.failure_category,
                    retries_used_here=retries_here,
                    remaining_deadline_seconds=self.timeout_manager.remaining(deadline_epoch),
                )
                if should_retry_here:
                    retries_here += 1
                    total_retries += 1
                    await self.usage_manager.record_attempt_failure(
                        provider=provider_name,
                        model=result.model,
                        duration_ms=result.latency_ms,
                        failure_category=result.failure_category,
                        is_retry=True,
                    )
                    await self.retry_manager.backoff(
                        retries_here - 1,
                        self.timeout_manager.remaining(deadline_epoch),
                    )
                    continue

                cooldown_applied = await self.health_manager.mark_failure(
                    provider_name,
                    category=result.failure_category,
                    retry_after_seconds=result.retry_after_seconds,
                    rate_limit_reset_seconds=result.rate_limit_reset_seconds,
                    error_summary=result.error_message,
                )
                rec = self.health_manager.get_record(provider_name)
                cooldown_exp = (
                    rec.cooldown_until
                    if rec and rec.cooldown_until not in (0.0, float("inf"))
                    else None
                )
                await self.usage_manager.record_attempt_failure(
                    provider=provider_name,
                    model=result.model,
                    duration_ms=result.latency_ms,
                    failure_category=result.failure_category,
                    cooldown_expiry=cooldown_exp,
                    switched_away=True,
                )
                await self._advance_pointer_from(provider_name)
                logger.info(
                    "AI provider failover triggered provider=%s category=%s cooldown=%.2fs",
                    provider_name,
                    result.failure_category.value,
                    cooldown_applied,
                )
                break

        raise self._build_unavailable_error(
            attempts=attempts,
            context_exceeded=saw_context_exceeded
            and all(
                a.failure_category == FailureCategory.CONTEXT_LENGTH_EXCEEDED for a in attempts
            ),
            deadline_exceeded=self.timeout_manager.remaining(deadline_epoch) <= 0.05,
        )

    def get_health_snapshots(self) -> list[ProviderTelemetrySnapshot]:
        return self.health_manager.snapshots()

    async def get_usage_snapshot(self) -> UsageSnapshot:
        return await self.usage_manager.snapshot()

    def describe_provider_states(self) -> list[AIProviderStatus]:
        return [
            AIProviderStatus(
                name=snap.name,
                configured=snap.configured,
                healthy=snap.state in (ProviderState.AVAILABLE, ProviderState.RECOVERING),
            )
            for snap in self.get_health_snapshots()
        ]

    @staticmethod
    def empty_usage_metrics() -> AIUsageMetrics:
        return AIUsageMetrics()
