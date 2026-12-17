from __future__ import annotations

from dataclasses import dataclass, field
from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, Field, SecretStr


class ProviderState(StrEnum):
    """Runtime availability and health states for configured AI providers."""

    AVAILABLE = "AVAILABLE"
    UNCONFIGURED = "UNCONFIGURED"
    DISABLED = "DISABLED"
    RATE_LIMITED = "RATE_LIMITED"
    QUOTA_EXHAUSTED = "QUOTA_EXHAUSTED"
    COOLDOWN = "COOLDOWN"
    UNHEALTHY = "UNHEALTHY"
    AUTHENTICATION_FAILED = "AUTHENTICATION_FAILED"
    RECOVERING = "RECOVERING"


class FailureCategory(StrEnum):
    """Normalized failure taxonomy returned by provider adapters and resilience guards."""

    NONE = "none"
    RATE_LIMIT = "rate_limit"
    DAILY_QUOTA_EXHAUSTED = "daily_quota_exhausted"
    TOKEN_QUOTA_EXHAUSTED = "token_quota_exhausted"
    INSUFFICIENT_CREDITS = "insufficient_credits"
    SERVER_ERROR = "server_error"
    NETWORK_ERROR = "network_error"
    TIMEOUT = "timeout"
    INVALID_CREDENTIALS = "invalid_credentials"
    INVALID_MODEL = "invalid_model"
    MALFORMED_RESPONSE = "malformed_response"
    EMPTY_RESPONSE = "empty_response"
    INVALID_JSON = "invalid_json"
    CONTEXT_LENGTH_EXCEEDED = "context_length_exceeded"
    CONTENT_POLICY_BLOCKED = "content_policy_blocked"
    CANCELLED = "cancelled"
    DISABLED_PROVIDER = "disabled_provider"
    UNCONFIGURED_PROVIDER = "unconfigured_provider"
    LIVE_DISABLED = "live_requests_disabled"


class AITaskType(StrEnum):
    """Central registry identifiers for all MINI career and resume AI tasks."""

    RESUME_EXTRACTION = "RESUME_EXTRACTION"
    DOCUMENT_INFORMATION_EXTRACTION = "DOCUMENT_INFORMATION_EXTRACTION"
    CAREER_MEMORY_EXTRACTION = "CAREER_MEMORY_EXTRACTION"
    JOB_DESCRIPTION_ANALYSIS = "JOB_DESCRIPTION_ANALYSIS"
    SKILL_EXTRACTION = "SKILL_EXTRACTION"
    JOB_MATCH_EXPLANATION = "JOB_MATCH_EXPLANATION"
    SKILL_GAP_ANALYSIS = "SKILL_GAP_ANALYSIS"
    RESUME_GENERATION = "RESUME_GENERATION"
    RESUME_ROASTER = "RESUME_ROASTER"
    RESUME_IMPROVEMENT = "RESUME_IMPROVEMENT"
    ATS_KEYWORD_ANALYSIS = "ATS_KEYWORD_ANALYSIS"
    RESUME_TEMPLATE_SELECTION = "RESUME_TEMPLATE_SELECTION"
    MINI_ASSISTANT = "MINI_ASSISTANT"
    APPLICATION_QUESTION_CLASSIFICATION = "APPLICATION_QUESTION_CLASSIFICATION"
    APPLICATION_AUTOFILL_SUGGESTION = "APPLICATION_AUTOFILL_SUGGESTION"
    APPLICATION_ANSWER_NORMALIZATION = "APPLICATION_ANSWER_NORMALIZATION"


class PrivacyClassification(StrEnum):
    """Data governance classifications controlling external transmission & log redaction."""

    PUBLIC_REFERENCE = "public_reference"
    JOB_POSTING_EXTERNAL = "job_posting_external"
    CANDIDATE_INTERNAL = "candidate_internal"
    CANDIDATE_CONFIDENTIAL = "candidate_confidential"


class AICapability(StrEnum):
    """Model and adapter execution capabilities."""

    CHAT = "chat"
    JSON_MODE = "json_mode"
    STRUCTURED_SCHEMA = "structured_schema"


class CircuitState(StrEnum):
    """Circuit breaker states protecting failing external AI providers."""

    CLOSED = "closed"
    OPEN = "open"
    HALF_OPEN = "half_open"


@dataclass(frozen=True)
class ProviderCapabilities:
    """Explicit provider/model capability and limit declaration."""

    context_window: int
    max_output_tokens: int
    supports_temperature: bool = True
    supports_json_mode: bool = True
    supports_structured_schema: bool = False
    supports_usage_reporting: bool = True


@dataclass(frozen=True)
class ProviderPricing:
    """Optional explicit token pricing per 1M tokens (never fabricated when absent)."""

    input_per_million_usd: float | None = None
    output_per_million_usd: float | None = None


@dataclass(frozen=True)
class ProviderConfig:
    """Immutable adapter runtime configuration without leaking secrets in repr."""

    name: str
    enabled: bool
    api_key: SecretStr | None
    model: str | None
    base_url: str
    timeout_seconds: float
    capabilities: ProviderCapabilities
    account_id: str | None = None
    app_referer: str | None = None
    app_title: str = "MINI"
    pricing: ProviderPricing = field(default_factory=ProviderPricing)

    def __repr__(self) -> str:
        has_key = bool(self.api_key and self.api_key.get_secret_value().strip())
        return (
            f"ProviderConfig(name={self.name!r}, enabled={self.enabled}, "
            f"model={self.model!r}, base_url={self.base_url!r}, api_key_configured={has_key})"
        )


class AIMessage(BaseModel):
    """Single prompt message submitted to an AI provider."""

    role: Literal["system", "user", "assistant"]
    content: str


class AIUsageMetrics(BaseModel):
    """Honest token accounting distinguishing provider-reported vs estimated counts."""

    input_tokens: int = Field(default=0, ge=0)
    output_tokens: int = Field(default=0, ge=0)
    total_tokens: int = Field(default=0, ge=0)
    usage_source: Literal["reported", "estimated", "unavailable"] = "unavailable"
    estimated_cost_usd: float | None = None


class AIRequest(BaseModel):
    """Standardized internal AI orchestration request."""

    request_id: str
    task_type: AITaskType
    messages: list[AIMessage]
    temperature: float | None = Field(default=None, ge=0.0, le=2.0)
    max_tokens: int | None = Field(default=None, ge=1, le=32768)
    require_json: bool = False
    response_schema: dict[str, Any] | None = None
    privacy_classification: PrivacyClassification = PrivacyClassification.CANDIDATE_INTERNAL
    candidate_consent_granted: bool = True
    estimated_input_tokens: int = Field(default=0, ge=0)
    deadline_seconds: float | None = Field(default=None, gt=0.0)
    allow_live_override: bool | None = None


class ProviderCallResult(BaseModel):
    """Normalized outcome returned by a single provider HTTP attempt."""

    provider: str
    model: str
    success: bool
    raw_text: str = ""
    usage: AIUsageMetrics = Field(default_factory=AIUsageMetrics)
    failure_category: FailureCategory = FailureCategory.NONE
    http_status: int | None = None
    error_message: str | None = None
    retry_after_seconds: float | None = None
    rate_limit_remaining_requests: int | None = None
    rate_limit_remaining_tokens: int | None = None
    rate_limit_reset_seconds: float | None = None
    latency_ms: float = 0.0
    finish_reason: str | None = None


class ProviderAttemptRecord(BaseModel):
    """Audit record for a single routing/retry attempt (safe for internal telemetry)."""

    provider: str
    model: str
    attempt_number: int
    success: bool
    failure_category: FailureCategory = FailureCategory.NONE
    http_status: int | None = None
    latency_ms: float = 0.0
    retry_after_seconds: float | None = None
    error_detail: str | None = None


class AIRouteResponse(BaseModel):
    """Unified engine result returned after routing, validation, and usage tracking."""

    request_id: str
    task_type: AITaskType
    provider_used: str
    model_used: str
    raw_text: str
    structured_data: dict[str, Any] | list[Any] | None = None
    usage: AIUsageMetrics
    latency_ms: float
    provider_switches: int = 0
    retry_attempts: int = 0
    attempts: list[ProviderAttemptRecord] = Field(default_factory=list)


class ProviderTelemetrySnapshot(BaseModel):
    """Read-only provider state snapshot safe for diagnostics and future DB sync."""

    name: str
    state: ProviderState
    circuit_state: CircuitState
    configured: bool
    enabled: bool
    model: str | None
    base_url: str
    consecutive_failures: int = 0
    cooldown_remaining_seconds: float = 0.0
    last_failure_category: FailureCategory = FailureCategory.NONE
    last_error_summary: str | None = None
    supports_usage_reporting: bool = True
