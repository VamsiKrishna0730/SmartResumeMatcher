from __future__ import annotations

import asyncio
from dataclasses import dataclass
from typing import Protocol

from pydantic import BaseModel, Field

from app.ai.models import AIUsageMetrics, FailureCategory


class UsagePersistencePort(Protocol):
    """Port interface for future Neon PostgreSQL / shared runtime usage persistence."""

    async def record_event(self, event: UsageEventRecord) -> None: ...


class UsageEventRecord(BaseModel):
    """Serializable AI usage/routing event ready for future database persistence."""

    request_id: str
    provider: str
    model: str
    task_type: str
    success: bool
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    usage_source: str = "unavailable"
    estimated_cost_usd: float | None = None
    duration_ms: float = 0.0
    retry_attempts: int = 0
    provider_switches: int = 0
    failure_category: str = FailureCategory.NONE.value


class NoOpUsagePersistenceStore:
    """In-memory stub used until Neon PostgreSQL persistence is connected."""

    async def record_event(self, event: UsageEventRecord) -> None:
        return None


@dataclass
class ProviderUsageBucket:
    """Per-provider & per-model runtime counters (process-local until DB integration)."""

    provider: str
    model: str
    input_tokens: int = 0
    output_tokens: int = 0
    total_tokens: int = 0
    reported_requests: int = 0
    estimated_requests: int = 0
    successful_requests: int = 0
    failed_requests: int = 0
    retry_attempts: int = 0
    provider_switches_from: int = 0
    rate_limit_events: int = 0
    total_duration_ms: float = 0.0
    cooldown_expiry: float | None = None
    estimated_cost_usd: float | None = None


class ProviderUsageSummary(BaseModel):
    """JSON-serializable summary of runtime counters per provider/model."""

    provider: str
    model: str
    input_tokens: int
    output_tokens: int
    total_tokens: int
    reported_requests: int
    estimated_requests: int
    successful_requests: int
    failed_requests: int
    retry_attempts: int
    provider_switches: int
    rate_limit_events: int
    total_duration_ms: float
    cooldown_expiry: float | None
    estimated_cost_usd: float | None


class UsageSnapshot(BaseModel):
    """Complete process-local AI usage report noting persistence scope honestly."""

    persistence_mode: str = "in_memory_process_local"
    resets_on_restart: bool = True
    total_requests_succeeded: int = 0
    total_requests_failed: int = 0
    total_provider_switches: int = 0
    total_tokens_consumed: int = 0
    providers: list[ProviderUsageSummary] = Field(default_factory=list)


class TokenUsageManager:
    """Tracks token consumption, latency, switches, rate limits, and optional costs in memory."""

    def __init__(self, persistence_port: UsagePersistencePort | None = None) -> None:
        self._persistence = persistence_port or NoOpUsagePersistenceStore()
        self._lock = asyncio.Lock()
        self._buckets: dict[tuple[str, str], ProviderUsageBucket] = {}
        self._total_switches = 0

    def _bucket(self, provider: str, model: str) -> ProviderUsageBucket:
        key = (provider, model)
        if key not in self._buckets:
            self._buckets[key] = ProviderUsageBucket(provider=provider, model=model)
        return self._buckets[key]

    async def record_attempt_failure(
        self,
        *,
        provider: str,
        model: str,
        duration_ms: float,
        failure_category: FailureCategory,
        cooldown_expiry: float | None = None,
        is_retry: bool = False,
        switched_away: bool = False,
    ) -> None:
        async with self._lock:
            bucket = self._bucket(provider, model)
            bucket.failed_requests += 1
            bucket.total_duration_ms += max(0.0, duration_ms)
            if is_retry:
                bucket.retry_attempts += 1
            if switched_away:
                bucket.provider_switches_from += 1
                self._total_switches += 1
            if failure_category in (
                FailureCategory.RATE_LIMIT,
                FailureCategory.DAILY_QUOTA_EXHAUSTED,
                FailureCategory.TOKEN_QUOTA_EXHAUSTED,
                FailureCategory.INSUFFICIENT_CREDITS,
            ):
                bucket.rate_limit_events += 1
            if cooldown_expiry is not None:
                bucket.cooldown_expiry = cooldown_expiry

    async def record_success(
        self,
        *,
        request_id: str,
        provider: str,
        model: str,
        task_type: str,
        usage: AIUsageMetrics,
        duration_ms: float,
        retry_attempts: int = 0,
        provider_switches: int = 0,
    ) -> None:
        async with self._lock:
            bucket = self._bucket(provider, model)
            bucket.successful_requests += 1
            bucket.input_tokens += usage.input_tokens
            bucket.output_tokens += usage.output_tokens
            bucket.total_tokens += usage.total_tokens
            bucket.total_duration_ms += max(0.0, duration_ms)
            bucket.retry_attempts += max(0, retry_attempts)
            bucket.cooldown_expiry = None
            if usage.usage_source == "reported":
                bucket.reported_requests += 1
            elif usage.usage_source == "estimated":
                bucket.estimated_requests += 1
            if usage.estimated_cost_usd is not None:
                bucket.estimated_cost_usd = round(
                    (bucket.estimated_cost_usd or 0.0) + usage.estimated_cost_usd,
                    8,
                )

        await self._persistence.record_event(
            UsageEventRecord(
                request_id=request_id,
                provider=provider,
                model=model,
                task_type=task_type,
                success=True,
                input_tokens=usage.input_tokens,
                output_tokens=usage.output_tokens,
                total_tokens=usage.total_tokens,
                usage_source=usage.usage_source,
                estimated_cost_usd=usage.estimated_cost_usd,
                duration_ms=duration_ms,
                retry_attempts=retry_attempts,
                provider_switches=provider_switches,
            )
        )

    async def snapshot(self) -> UsageSnapshot:
        async with self._lock:
            summaries = [
                ProviderUsageSummary(
                    provider=b.provider,
                    model=b.model,
                    input_tokens=b.input_tokens,
                    output_tokens=b.output_tokens,
                    total_tokens=b.total_tokens,
                    reported_requests=b.reported_requests,
                    estimated_requests=b.estimated_requests,
                    successful_requests=b.successful_requests,
                    failed_requests=b.failed_requests,
                    retry_attempts=b.retry_attempts,
                    provider_switches=b.provider_switches_from,
                    rate_limit_events=b.rate_limit_events,
                    total_duration_ms=round(b.total_duration_ms, 2),
                    cooldown_expiry=b.cooldown_expiry,
                    estimated_cost_usd=b.estimated_cost_usd,
                )
                for b in self._buckets.values()
            ]
            return UsageSnapshot(
                total_requests_succeeded=sum(s.successful_requests for s in summaries),
                total_requests_failed=sum(s.failed_requests for s in summaries),
                total_provider_switches=self._total_switches,
                total_tokens_consumed=sum(s.total_tokens for s in summaries),
                providers=summaries,
            )
