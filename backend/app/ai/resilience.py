from __future__ import annotations

import asyncio
import random
import re
import time
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from datetime import UTC, datetime
from email.utils import parsedate_to_datetime
from typing import Protocol

from app.ai.models import (
    CircuitState,
    FailureCategory,
    ProviderConfig,
    ProviderState,
    ProviderTelemetrySnapshot,
)

_DURATION_PART_PATTERN = re.compile(r"(\d+(?:\.\d+)?)(ms|h|m|s)")

_NO_RETRY_FAILURES = frozenset(
    {
        FailureCategory.INVALID_CREDENTIALS,
        FailureCategory.INVALID_MODEL,
        FailureCategory.DAILY_QUOTA_EXHAUSTED,
        FailureCategory.TOKEN_QUOTA_EXHAUSTED,
        FailureCategory.INSUFFICIENT_CREDITS,
        FailureCategory.CONTEXT_LENGTH_EXCEEDED,
        FailureCategory.CONTENT_POLICY_BLOCKED,
        FailureCategory.CANCELLED,
        FailureCategory.DISABLED_PROVIDER,
        FailureCategory.UNCONFIGURED_PROVIDER,
        FailureCategory.LIVE_DISABLED,
    }
)


class Clock(Protocol):
    """Abstract clock supporting deterministic test control without monkeypatching globals."""

    def now(self) -> float: ...


class SystemClock:
    """Monotonic wall clock used in normal backend runtime."""

    def now(self) -> float:
        return time.monotonic()


def parse_duration_seconds(raw_value: str | None) -> float | None:
    """Parse numeric seconds, HTTP-date Retry-After, or provider strings like '2m59.56s'."""
    if raw_value is None:
        return None
    cleaned = raw_value.strip()
    if not cleaned:
        return None

    try:
        seconds = float(cleaned)
        return max(0.0, seconds)
    except ValueError:
        pass

    matches = _DURATION_PART_PATTERN.findall(cleaned.lower())
    if matches:
        total = 0.0
        for amount_str, unit in matches:
            amount = float(amount_str)
            if unit == "h":
                total += amount * 3600.0
            elif unit == "m":
                total += amount * 60.0
            elif unit == "s":
                total += amount
            elif unit == "ms":
                total += amount / 1000.0
        return max(0.0, total)

    try:
        parsed_dt = parsedate_to_datetime(cleaned)
        if parsed_dt.tzinfo is None:
            parsed_dt = parsed_dt.replace(tzinfo=UTC)
        delta = (parsed_dt - datetime.now(UTC)).total_seconds()
        return max(0.0, delta)
    except (TypeError, ValueError):
        return None


@dataclass
class ProviderRuntimeRecord:
    """Mutable process-local runtime state for a single registered AI provider."""

    config: ProviderConfig
    configured: bool
    state: ProviderState
    circuit_state: CircuitState = CircuitState.CLOSED
    consecutive_failures: int = 0
    cooldown_until: float = 0.0
    last_failure_category: FailureCategory = FailureCategory.NONE
    last_error_summary: str | None = None
    lock: asyncio.Lock = field(default_factory=asyncio.Lock)


class RateLimitManager:
    """Computes cooldown durations from Retry-After / reset headers and configured defaults."""

    def __init__(self, default_cooldown_seconds: float = 60.0) -> None:
        self.default_cooldown_seconds = max(1.0, default_cooldown_seconds)

    def resolve_cooldown_seconds(
        self,
        *,
        failure_category: FailureCategory,
        retry_after_seconds: float | None = None,
        rate_limit_reset_seconds: float | None = None,
    ) -> float:
        if retry_after_seconds is not None and retry_after_seconds > 0:
            return retry_after_seconds
        if rate_limit_reset_seconds is not None and rate_limit_reset_seconds > 0:
            return rate_limit_reset_seconds
        if failure_category in (
            FailureCategory.DAILY_QUOTA_EXHAUSTED,
            FailureCategory.TOKEN_QUOTA_EXHAUSTED,
            FailureCategory.INSUFFICIENT_CREDITS,
        ):
            return max(self.default_cooldown_seconds, 120.0)
        return self.default_cooldown_seconds


class CircuitBreakerManager:
    """Guards unstable providers by opening circuits after consecutive failures."""

    def __init__(self, failure_threshold: int = 2) -> None:
        self.failure_threshold = max(1, failure_threshold)

    def on_success(self, record: ProviderRuntimeRecord) -> None:
        record.consecutive_failures = 0
        record.circuit_state = CircuitState.CLOSED
        record.cooldown_until = 0.0
        record.last_failure_category = FailureCategory.NONE
        record.last_error_summary = None
        record.state = ProviderState.AVAILABLE

    def on_failure(
        self,
        record: ProviderRuntimeRecord,
        *,
        category: FailureCategory,
        now: float,
        cooldown_seconds: float,
        error_summary: str | None,
    ) -> None:
        record.consecutive_failures += 1
        record.last_failure_category = category
        record.last_error_summary = error_summary

        if category == FailureCategory.INVALID_CREDENTIALS:
            record.circuit_state = CircuitState.OPEN
            record.state = ProviderState.AUTHENTICATION_FAILED
            record.cooldown_until = float("inf")
            return

        if category == FailureCategory.INVALID_MODEL:
            record.circuit_state = CircuitState.OPEN
            record.state = ProviderState.UNHEALTHY
            record.cooldown_until = float("inf")
            return

        if category == FailureCategory.RATE_LIMIT:
            record.circuit_state = CircuitState.OPEN
            record.state = ProviderState.RATE_LIMITED
            record.cooldown_until = now + cooldown_seconds
            return

        if category in (
            FailureCategory.DAILY_QUOTA_EXHAUSTED,
            FailureCategory.TOKEN_QUOTA_EXHAUSTED,
            FailureCategory.INSUFFICIENT_CREDITS,
        ):
            record.circuit_state = CircuitState.OPEN
            record.state = ProviderState.QUOTA_EXHAUSTED
            record.cooldown_until = now + cooldown_seconds
            return

        if record.consecutive_failures >= self.failure_threshold:
            record.circuit_state = CircuitState.OPEN
            record.state = ProviderState.COOLDOWN
            record.cooldown_until = now + cooldown_seconds
        else:
            record.state = ProviderState.UNHEALTHY


class ProviderHealthManager:
    """Tracks per-provider runtime health and performs cooldown/recovery transitions."""

    def __init__(
        self,
        *,
        clock: Clock | None = None,
        rate_limit_manager: RateLimitManager | None = None,
        circuit_breaker: CircuitBreakerManager | None = None,
    ) -> None:
        self.clock = clock or SystemClock()
        self.rate_limit_manager = rate_limit_manager or RateLimitManager()
        self.circuit_breaker = circuit_breaker or CircuitBreakerManager()
        self._records: dict[str, ProviderRuntimeRecord] = {}

    def register(self, config: ProviderConfig, *, configured: bool) -> None:
        if not config.enabled:
            initial_state = ProviderState.DISABLED
        elif not configured:
            initial_state = ProviderState.UNCONFIGURED
        else:
            initial_state = ProviderState.AVAILABLE

        self._records[config.name] = ProviderRuntimeRecord(
            config=config,
            configured=configured,
            state=initial_state,
        )

    def get_record(self, provider_name: str) -> ProviderRuntimeRecord | None:
        return self._records.get(provider_name)

    def refresh_state(self, provider_name: str) -> ProviderState:
        record = self._records[provider_name]
        if not record.config.enabled:
            record.state = ProviderState.DISABLED
            return record.state
        if not record.configured:
            record.state = ProviderState.UNCONFIGURED
            return record.state
        if record.state in (
            ProviderState.AUTHENTICATION_FAILED,
            ProviderState.UNHEALTHY,
        ) and record.last_failure_category in (
            FailureCategory.INVALID_CREDENTIALS,
            FailureCategory.INVALID_MODEL,
        ):
            return record.state

        now = self.clock.now()
        if (
            record.state
            in (
                ProviderState.RATE_LIMITED,
                ProviderState.QUOTA_EXHAUSTED,
                ProviderState.COOLDOWN,
            )
            and now >= record.cooldown_until
        ):
            record.circuit_state = CircuitState.HALF_OPEN
            record.state = ProviderState.RECOVERING
        return record.state

    def is_eligible(self, provider_name: str) -> bool:
        state = self.refresh_state(provider_name)
        return state in (ProviderState.AVAILABLE, ProviderState.RECOVERING)

    async def mark_success(self, provider_name: str) -> None:
        record = self._records[provider_name]
        async with record.lock:
            self.circuit_breaker.on_success(record)

    async def mark_failure(
        self,
        provider_name: str,
        *,
        category: FailureCategory,
        retry_after_seconds: float | None = None,
        rate_limit_reset_seconds: float | None = None,
        error_summary: str | None = None,
    ) -> float:
        record = self._records[provider_name]
        async with record.lock:
            if category in (
                FailureCategory.CONTEXT_LENGTH_EXCEEDED,
                FailureCategory.CONTENT_POLICY_BLOCKED,
                FailureCategory.CANCELLED,
            ):
                return 0.0

            cooldown = self.rate_limit_manager.resolve_cooldown_seconds(
                failure_category=category,
                retry_after_seconds=retry_after_seconds,
                rate_limit_reset_seconds=rate_limit_reset_seconds,
            )
            self.circuit_breaker.on_failure(
                record,
                category=category,
                now=self.clock.now(),
                cooldown_seconds=cooldown,
                error_summary=error_summary,
            )
            return cooldown

    def snapshots(self) -> list[ProviderTelemetrySnapshot]:
        now = self.clock.now()
        results: list[ProviderTelemetrySnapshot] = []
        for name, record in self._records.items():
            state = self.refresh_state(name)
            remaining = 0.0
            if record.cooldown_until not in (0.0, float("inf")) and record.cooldown_until > now:
                remaining = round(record.cooldown_until - now, 2)
            results.append(
                ProviderTelemetrySnapshot(
                    name=name,
                    state=state,
                    circuit_state=record.circuit_state,
                    configured=record.configured,
                    enabled=record.config.enabled,
                    model=record.config.model,
                    base_url=record.config.base_url,
                    consecutive_failures=record.consecutive_failures,
                    cooldown_remaining_seconds=remaining,
                    last_failure_category=record.last_failure_category,
                    last_error_summary=record.last_error_summary,
                    supports_usage_reporting=record.config.capabilities.supports_usage_reporting,
                )
            )
        return results


class ProviderAvailabilityManager:
    """Computes ordered eligible providers starting cleanly from cyclic pointer index."""

    def __init__(self, health_manager: ProviderHealthManager, provider_order: list[str]) -> None:
        self.health_manager = health_manager
        self.provider_order = list(provider_order)

    def cyclic_candidates(self, start_index: int) -> list[str]:
        if not self.provider_order:
            return []
        total = len(self.provider_order)
        idx = start_index % total
        rotated = self.provider_order[idx:] + self.provider_order[:idx]
        return [name for name in rotated if self.health_manager.is_eligible(name)]

    def any_configured(self) -> bool:
        for name in self.provider_order:
            rec = self.health_manager.get_record(name)
            if rec and rec.config.enabled and rec.configured:
                return True
        return False


class RetryManager:
    """Bounded exponential-backoff retry manager preventing infinite retry loops."""

    def __init__(
        self,
        *,
        max_retries_per_provider: int = 1,
        base_delay_seconds: float = 0.15,
        max_delay_seconds: float = 2.0,
        sleep_fn: Callable[[float], Awaitable[None]] | None = None,
    ) -> None:
        self.max_retries_per_provider = max(0, max_retries_per_provider)
        self.base_delay_seconds = max(0.0, base_delay_seconds)
        self.max_delay_seconds = max(0.0, max_delay_seconds)
        self.sleep_fn = sleep_fn or asyncio.sleep

    def should_retry_same_provider(
        self,
        *,
        failure_category: FailureCategory,
        retries_used_here: int,
        remaining_deadline_seconds: float | None,
    ) -> bool:
        if retries_used_here >= self.max_retries_per_provider:
            return False
        if failure_category in _NO_RETRY_FAILURES:
            return False
        if failure_category == FailureCategory.RATE_LIMIT:
            return False
        if remaining_deadline_seconds is not None and remaining_deadline_seconds <= 0.1:
            return False
        return failure_category in (
            FailureCategory.SERVER_ERROR,
            FailureCategory.NETWORK_ERROR,
            FailureCategory.TIMEOUT,
            FailureCategory.EMPTY_RESPONSE,
            FailureCategory.MALFORMED_RESPONSE,
            FailureCategory.INVALID_JSON,
        )

    async def backoff(self, attempt_index: int, remaining_deadline: float | None) -> None:
        raw = min(self.max_delay_seconds, self.base_delay_seconds * (2**attempt_index))
        jitter = raw * (0.85 + random.random() * 0.3)
        delay = min(jitter, remaining_deadline * 0.4) if remaining_deadline is not None else jitter
        if delay > 0:
            await self.sleep_fn(delay)


class TimeoutManager:
    """Enforces bounded per-request timeouts and overall request deadlines."""

    def __init__(
        self, *, clock: Clock | None = None, default_deadline_seconds: float = 75.0
    ) -> None:
        self.clock = clock or SystemClock()
        self.default_deadline_seconds = max(1.0, default_deadline_seconds)

    def start_deadline(self, requested_deadline: float | None) -> float:
        limit = (
            requested_deadline if requested_deadline is not None else self.default_deadline_seconds
        )
        return self.clock.now() + max(0.1, limit)

    def remaining(self, deadline_epoch: float) -> float:
        return max(0.0, deadline_epoch - self.clock.now())

    def effective_attempt_timeout(self, configured_timeout: float, deadline_epoch: float) -> float:
        return max(0.0, min(configured_timeout, self.remaining(deadline_epoch)))
