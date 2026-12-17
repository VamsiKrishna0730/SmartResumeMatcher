from __future__ import annotations

import asyncio
import json
import time
from abc import ABC, abstractmethod
from collections.abc import Iterable
from typing import Any

import httpx

from app.ai.models import (
    AIRequest,
    AIUsageMetrics,
    FailureCategory,
    ProviderCallResult,
    ProviderCapabilities,
    ProviderConfig,
    ProviderPricing,
)
from app.ai.resilience import parse_duration_seconds
from app.ai.security import collect_secret_values, redact_secrets
from app.core.config import Settings

DEFAULT_PROVIDER_MODELS: dict[str, str] = {
    "openrouter": "meta-llama/llama-3.3-70b-instruct:free",
    "groq": "llama-3.3-70b-versatile",
    "cerebras": "qwen-3.8-27b",
    "cloudflare": "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
}

DEFAULT_PROVIDER_CAPABILITIES: dict[str, ProviderCapabilities] = {
    "openrouter": ProviderCapabilities(
        context_window=131072,
        max_output_tokens=4096,
        supports_temperature=True,
        supports_json_mode=True,
        supports_structured_schema=True,
        supports_usage_reporting=True,
    ),
    "groq": ProviderCapabilities(
        context_window=131072,
        max_output_tokens=8192,
        supports_temperature=True,
        supports_json_mode=True,
        supports_structured_schema=False,
        supports_usage_reporting=True,
    ),
    "cerebras": ProviderCapabilities(
        context_window=65536,
        max_output_tokens=8192,
        supports_temperature=True,
        supports_json_mode=True,
        supports_structured_schema=True,
        supports_usage_reporting=True,
    ),
    "cloudflare": ProviderCapabilities(
        context_window=32768,
        max_output_tokens=4096,
        supports_temperature=True,
        supports_json_mode=True,
        supports_structured_schema=True,
        supports_usage_reporting=False,
    ),
    "aws_gpu": ProviderCapabilities(context_window=32768, max_output_tokens=4096),
    "azure_gpu": ProviderCapabilities(context_window=32768, max_output_tokens=4096),
    "custom_hosted": ProviderCapabilities(context_window=32768, max_output_tokens=4096),
}


def _safe_int(value: Any) -> int | None:
    if value is None or isinstance(value, bool):
        return None
    try:
        return int(value)
    except (TypeError, ValueError):
        return None


def _estimate_tokens_from_text(text: str) -> int:
    stripped = text.strip()
    if not stripped:
        return 0
    return max(1, (len(stripped) + 3) // 4)


def _compute_cost(usage: AIUsageMetrics, pricing: ProviderPricing) -> float | None:
    if pricing.input_per_million_usd is None or pricing.output_per_million_usd is None:
        return None
    cost = (usage.input_tokens / 1_000_000.0) * pricing.input_per_million_usd + (
        usage.output_tokens / 1_000_000.0
    ) * pricing.output_per_million_usd
    return round(cost, 8)


class BaseAIProviderAdapter(ABC):
    """Abstract base interface for every MINI cloud or hosted AI provider adapter."""

    def __init__(self, config: ProviderConfig, *, known_secrets: Iterable[str] = ()) -> None:
        self.config = config
        self._known_secrets = tuple(known_secrets)

    @property
    def name(self) -> str:
        return self.config.name

    def is_configured(self) -> bool:
        has_key = bool(self.config.api_key and self.config.api_key.get_secret_value().strip())
        has_model = bool(self.config.model and self.config.model.strip())
        has_url = bool(self.config.base_url and self.config.base_url.strip())
        return has_key and has_model and has_url

    @abstractmethod
    def endpoint_url(self) -> str:
        """Return concrete request URL for this adapter."""

    def build_headers(self) -> dict[str, str]:
        token = self.config.api_key.get_secret_value().strip() if self.config.api_key else ""
        return {
            "Authorization": f"Bearer {token}",
            "Content-Type": "application/json",
        }

    @abstractmethod
    def build_payload(self, request: AIRequest) -> dict[str, Any]:
        """Map unified AIRequest into provider-specific JSON body."""

    @abstractmethod
    def parse_success_response(
        self,
        data: dict[str, Any],
        headers: httpx.Headers,
        request: AIRequest,
        latency_ms: float,
    ) -> ProviderCallResult:
        """Map provider JSON payload into normalized ProviderCallResult."""

    def parse_rate_limit_headers(
        self, headers: httpx.Headers
    ) -> tuple[float | None, int | None, int | None, float | None]:
        retry_after = parse_duration_seconds(headers.get("retry-after"))
        rem_requests = _safe_int(headers.get("x-ratelimit-remaining-requests"))
        rem_tokens = _safe_int(headers.get("x-ratelimit-remaining-tokens"))
        reset_req = parse_duration_seconds(headers.get("x-ratelimit-reset-requests"))
        reset_tok = parse_duration_seconds(headers.get("x-ratelimit-reset-tokens"))
        reset_candidates = [x for x in (reset_req, reset_tok) if x is not None]
        reset_seconds = max(reset_candidates) if reset_candidates else None
        return retry_after, rem_requests, rem_tokens, reset_seconds

    def classify_error(
        self,
        *,
        status_code: int | None,
        body_text: str,
        headers: httpx.Headers | None = None,
    ) -> FailureCategory:
        lower = body_text.lower()
        if status_code in (401, 403):
            if "insufficient" in lower and ("credit" in lower or "quota" in lower):
                return FailureCategory.INSUFFICIENT_CREDITS
            return FailureCategory.INVALID_CREDENTIALS
        if status_code == 402 or "insufficient credit" in lower or "credits exhausted" in lower:
            return FailureCategory.INSUFFICIENT_CREDITS
        if status_code == 429:
            if "daily" in lower or "per day" in lower or "rpd" in lower or "quota" in lower:
                return FailureCategory.DAILY_QUOTA_EXHAUSTED
            if "tpd" in lower or "token limit" in lower or "token quota" in lower:
                return FailureCategory.TOKEN_QUOTA_EXHAUSTED
            return FailureCategory.RATE_LIMIT
        if status_code in (400, 404, 413, 422):
            if (
                "context length" in lower
                or "maximum context" in lower
                or "too many tokens" in lower
                or "context_length_exceeded" in lower
            ):
                return FailureCategory.CONTEXT_LENGTH_EXCEEDED
            if "model" in lower and (
                "not found" in lower
                or "invalid" in lower
                or "does not exist" in lower
                or "unsupported" in lower
                or "unknown model" in lower
            ):
                return FailureCategory.INVALID_MODEL
            if (
                "content policy" in lower
                or "safety" in lower
                or "moderation" in lower
                or "policy violation" in lower
            ):
                return FailureCategory.CONTENT_POLICY_BLOCKED
            return FailureCategory.MALFORMED_RESPONSE
        if status_code is not None and 500 <= status_code <= 599:
            return FailureCategory.SERVER_ERROR
        return FailureCategory.MALFORMED_RESPONSE

    def _safe_error_text(self, raw_text: str) -> str:
        return redact_secrets(raw_text[:400], self._known_secrets, redact_pii=True)

    async def invoke(
        self,
        request: AIRequest,
        client: httpx.AsyncClient,
        *,
        timeout_seconds: float,
    ) -> ProviderCallResult:
        model_name = self.config.model or ""
        if not self.config.enabled:
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=FailureCategory.DISABLED_PROVIDER,
                error_message="Provider is disabled by configuration.",
            )
        if not self.is_configured():
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=FailureCategory.UNCONFIGURED_PROVIDER,
                error_message="Provider credentials or model configuration is missing.",
            )

        started = time.perf_counter()
        payload = self.build_payload(request)
        headers = self.build_headers()
        url = self.endpoint_url()

        try:
            response = await client.post(
                url,
                headers=headers,
                json=payload,
                timeout=timeout_seconds,
            )
        except asyncio.CancelledError:
            raise
        except httpx.TimeoutException as exc:
            elapsed = round((time.perf_counter() - started) * 1000, 2)
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=FailureCategory.TIMEOUT,
                error_message=self._safe_error_text(f"Request timed out: {type(exc).__name__}"),
                latency_ms=elapsed,
            )
        except httpx.RequestError as exc:
            elapsed = round((time.perf_counter() - started) * 1000, 2)
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=FailureCategory.NETWORK_ERROR,
                error_message=self._safe_error_text(f"Network error: {type(exc).__name__}"),
                latency_ms=elapsed,
            )

        elapsed = round((time.perf_counter() - started) * 1000, 2)
        retry_after, rem_req, rem_tok, reset_sec = self.parse_rate_limit_headers(response.headers)

        if response.status_code >= 400:
            category = self.classify_error(
                status_code=response.status_code,
                body_text=response.text,
                headers=response.headers,
            )
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=category,
                http_status=response.status_code,
                retry_after_seconds=retry_after,
                rate_limit_remaining_requests=rem_req,
                rate_limit_remaining_tokens=rem_tok,
                rate_limit_reset_seconds=reset_sec,
                error_message=self._safe_error_text(response.text),
                latency_ms=elapsed,
            )

        try:
            data = response.json()
        except (ValueError, json.JSONDecodeError):
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=FailureCategory.MALFORMED_RESPONSE,
                http_status=response.status_code,
                error_message="Provider returned non-JSON HTTP 2xx payload.",
                latency_ms=elapsed,
            )

        if not isinstance(data, dict):
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=FailureCategory.MALFORMED_RESPONSE,
                http_status=response.status_code,
                error_message="Provider returned unexpected JSON root type.",
                latency_ms=elapsed,
            )

        result = self.parse_success_response(data, response.headers, request, elapsed)
        if result.success and not result.raw_text.strip():
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=FailureCategory.EMPTY_RESPONSE,
                http_status=response.status_code,
                error_message="Provider returned empty response text.",
                latency_ms=elapsed,
            )
        return result


class OpenAICompatibleChatAdapter(BaseAIProviderAdapter):
    """Shared chat completions mapping for OpenRouter, Groq, and Cerebras."""

    def endpoint_url(self) -> str:
        return f"{self.config.base_url.rstrip('/')}/chat/completions"

    def build_payload(self, request: AIRequest) -> dict[str, Any]:
        max_tokens = min(
            request.max_tokens or self.config.capabilities.max_output_tokens,
            self.config.capabilities.max_output_tokens,
        )
        payload: dict[str, Any] = {
            "model": self.config.model,
            "messages": [{"role": m.role, "content": m.content} for m in request.messages],
            "max_tokens": max_tokens,
        }
        if request.temperature is not None and self.config.capabilities.supports_temperature:
            payload["temperature"] = request.temperature

        if request.response_schema and self.config.capabilities.supports_structured_schema:
            payload["response_format"] = {
                "type": "json_schema",
                "json_schema": {
                    "name": f"mini_{request.task_type.value.lower()}",
                    "strict": True,
                    "schema": request.response_schema,
                },
            }
        elif request.require_json and self.config.capabilities.supports_json_mode:
            payload["response_format"] = {"type": "json_object"}
        return payload

    def parse_success_response(
        self,
        data: dict[str, Any],
        headers: httpx.Headers,
        request: AIRequest,
        latency_ms: float,
    ) -> ProviderCallResult:
        retry_after, rem_req, rem_tok, reset_sec = self.parse_rate_limit_headers(headers)
        model_name = str(data.get("model") or self.config.model or "")
        choices = data.get("choices")
        if not isinstance(choices, list) or not choices:
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=FailureCategory.MALFORMED_RESPONSE,
                http_status=200,
                error_message="Missing choices list in provider completion response.",
                latency_ms=latency_ms,
            )

        first = choices[0] if isinstance(choices[0], dict) else {}
        message = first.get("message") if isinstance(first.get("message"), dict) else {}
        raw_content = message.get("content")
        if isinstance(raw_content, list):
            raw_text = "".join(
                str(part.get("text", "")) for part in raw_content if isinstance(part, dict)
            )
        else:
            raw_text = str(raw_content or "")

        finish_reason = str(first.get("finish_reason") or "") or None
        usage_raw = data.get("usage")
        if isinstance(usage_raw, dict):
            in_tok = _safe_int(usage_raw.get("prompt_tokens")) or 0
            out_tok = _safe_int(usage_raw.get("completion_tokens")) or 0
            tot_tok = _safe_int(usage_raw.get("total_tokens")) or (in_tok + out_tok)
            usage = AIUsageMetrics(
                input_tokens=in_tok,
                output_tokens=out_tok,
                total_tokens=tot_tok,
                usage_source="reported",
            )
        else:
            est_in = request.estimated_input_tokens or sum(
                _estimate_tokens_from_text(m.content) for m in request.messages
            )
            est_out = _estimate_tokens_from_text(raw_text)
            usage = AIUsageMetrics(
                input_tokens=est_in,
                output_tokens=est_out,
                total_tokens=est_in + est_out,
                usage_source="estimated",
            )
        usage.estimated_cost_usd = _compute_cost(usage, self.config.pricing)

        return ProviderCallResult(
            provider=self.name,
            model=model_name,
            success=True,
            raw_text=raw_text,
            usage=usage,
            http_status=200,
            retry_after_seconds=retry_after,
            rate_limit_remaining_requests=rem_req,
            rate_limit_remaining_tokens=rem_tok,
            rate_limit_reset_seconds=reset_sec,
            latency_ms=latency_ms,
            finish_reason=finish_reason,
        )


class OpenRouterAdapter(OpenAICompatibleChatAdapter):
    """OpenRouter Chat Completions adapter supporting optional attribution headers."""

    def build_headers(self) -> dict[str, str]:
        headers = super().build_headers()
        if self.config.app_referer:
            headers["HTTP-Referer"] = self.config.app_referer
        if self.config.app_title:
            headers["X-Title"] = self.config.app_title
        return headers


class GroqAdapter(OpenAICompatibleChatAdapter):
    """Groq OpenAI-compatible Chat Completions adapter with RPD/TPM header inspection."""


class CerebrasAdapter(OpenAICompatibleChatAdapter):
    """Cerebras Inference API adapter."""


class CloudflareWorkersAIAdapter(BaseAIProviderAdapter):
    """Cloudflare Workers AI REST adapter handling Cloudflare account URL & result envelope."""

    def is_configured(self) -> bool:
        has_account = bool(self.config.account_id and self.config.account_id.strip())
        return super().is_configured() and has_account

    def endpoint_url(self) -> str:
        account_id = (self.config.account_id or "").strip()
        model = (self.config.model or "").strip().lstrip("/")
        return f"{self.config.base_url.rstrip('/')}/accounts/{account_id}/ai/run/{model}"

    def build_payload(self, request: AIRequest) -> dict[str, Any]:
        max_tokens = min(
            request.max_tokens or self.config.capabilities.max_output_tokens,
            self.config.capabilities.max_output_tokens,
        )
        payload: dict[str, Any] = {
            "messages": [{"role": m.role, "content": m.content} for m in request.messages],
            "max_tokens": max_tokens,
        }
        if request.temperature is not None and self.config.capabilities.supports_temperature:
            payload["temperature"] = request.temperature
        if request.response_schema and self.config.capabilities.supports_structured_schema:
            payload["response_format"] = {
                "type": "json_schema",
                "json_schema": request.response_schema,
            }
        elif request.require_json and self.config.capabilities.supports_json_mode:
            payload["response_format"] = {"type": "json_object"}
        return payload

    def parse_success_response(
        self,
        data: dict[str, Any],
        headers: httpx.Headers,
        request: AIRequest,
        latency_ms: float,
    ) -> ProviderCallResult:
        retry_after, rem_req, rem_tok, reset_sec = self.parse_rate_limit_headers(headers)
        model_name = self.config.model or ""

        if data.get("success") is False:
            errors = data.get("errors")
            err_msg = (
                json.dumps(errors) if errors else "Cloudflare Workers AI reported success=false"
            )
            category = self.classify_error(status_code=502, body_text=err_msg, headers=headers)
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=category,
                http_status=200,
                error_message=self._safe_error_text(err_msg),
                latency_ms=latency_ms,
            )

        result = data.get("result")
        if not isinstance(result, dict):
            return ProviderCallResult(
                provider=self.name,
                model=model_name,
                success=False,
                failure_category=FailureCategory.MALFORMED_RESPONSE,
                http_status=200,
                error_message="Cloudflare envelope missing 'result' object.",
                latency_ms=latency_ms,
            )

        raw_text = str(result.get("response") or "")
        usage_raw = result.get("usage")
        if isinstance(usage_raw, dict):
            in_tok = _safe_int(usage_raw.get("prompt_tokens")) or 0
            out_tok = _safe_int(usage_raw.get("completion_tokens")) or 0
            tot_tok = _safe_int(usage_raw.get("total_tokens")) or (in_tok + out_tok)
            usage = AIUsageMetrics(
                input_tokens=in_tok,
                output_tokens=out_tok,
                total_tokens=tot_tok,
                usage_source="reported",
            )
        else:
            est_in = request.estimated_input_tokens or sum(
                _estimate_tokens_from_text(m.content) for m in request.messages
            )
            est_out = _estimate_tokens_from_text(raw_text)
            usage = AIUsageMetrics(
                input_tokens=est_in,
                output_tokens=est_out,
                total_tokens=est_in + est_out,
                usage_source="estimated",
            )
        usage.estimated_cost_usd = _compute_cost(usage, self.config.pricing)

        return ProviderCallResult(
            provider=self.name,
            model=model_name,
            success=True,
            raw_text=raw_text,
            usage=usage,
            http_status=200,
            retry_after_seconds=retry_after,
            rate_limit_remaining_requests=rem_req,
            rate_limit_remaining_tokens=rem_tok,
            rate_limit_reset_seconds=reset_sec,
            latency_ms=latency_ms,
        )


class DisabledHostedGPUAdapter(OpenAICompatibleChatAdapter):
    """Readiness interface stub for AWS GPU, Azure GPU, or custom hosted inference endpoints."""

    def is_configured(self) -> bool:
        return self.config.enabled and super().is_configured()


class AIProviderFactory:
    """Constructs provider configs and typed adapter instances from application Settings."""

    @staticmethod
    def build_configs(settings: Settings) -> dict[str, ProviderConfig]:
        return {
            "openrouter": ProviderConfig(
                name="openrouter",
                enabled=settings.openrouter_enabled,
                api_key=settings.openrouter_api_key,
                model=settings.resolve_provider_model("openrouter")
                or (DEFAULT_PROVIDER_MODELS["openrouter"] if settings.openrouter_api_key else None),
                base_url=settings.openrouter_base_url,
                timeout_seconds=settings.ai_request_timeout_seconds,
                capabilities=DEFAULT_PROVIDER_CAPABILITIES["openrouter"],
                app_referer=settings.frontend_url,
                app_title=settings.app_name,
            ),
            "groq": ProviderConfig(
                name="groq",
                enabled=settings.groq_enabled,
                api_key=settings.groq_api_key,
                model=settings.resolve_provider_model("groq")
                or (DEFAULT_PROVIDER_MODELS["groq"] if settings.groq_api_key else None),
                base_url=settings.groq_base_url,
                timeout_seconds=settings.ai_request_timeout_seconds,
                capabilities=DEFAULT_PROVIDER_CAPABILITIES["groq"],
            ),
            "cerebras": ProviderConfig(
                name="cerebras",
                enabled=settings.cerebras_enabled,
                api_key=settings.cerebras_api_key,
                model=settings.resolve_provider_model("cerebras")
                or (DEFAULT_PROVIDER_MODELS["cerebras"] if settings.cerebras_api_key else None),
                base_url=settings.cerebras_base_url,
                timeout_seconds=settings.ai_request_timeout_seconds,
                capabilities=DEFAULT_PROVIDER_CAPABILITIES["cerebras"],
            ),
            "cloudflare": ProviderConfig(
                name="cloudflare",
                enabled=settings.cloudflare_enabled,
                api_key=settings.cloudflare_api_token,
                account_id=settings.cloudflare_account_id,
                model=settings.resolve_provider_model("cloudflare")
                or (
                    DEFAULT_PROVIDER_MODELS["cloudflare"]
                    if (settings.cloudflare_api_token and settings.cloudflare_account_id)
                    else None
                ),
                base_url=settings.cloudflare_base_url,
                timeout_seconds=settings.ai_request_timeout_seconds,
                capabilities=DEFAULT_PROVIDER_CAPABILITIES["cloudflare"],
            ),
            "aws_gpu": ProviderConfig(
                name="aws_gpu",
                enabled=settings.aws_gpu_enabled,
                api_key=settings.aws_gpu_api_key,
                model=settings.aws_gpu_model,
                base_url=settings.aws_gpu_base_url or "",
                timeout_seconds=settings.ai_request_timeout_seconds,
                capabilities=DEFAULT_PROVIDER_CAPABILITIES["aws_gpu"],
            ),
            "azure_gpu": ProviderConfig(
                name="azure_gpu",
                enabled=settings.azure_gpu_enabled,
                api_key=settings.azure_gpu_api_key,
                model=settings.azure_gpu_model,
                base_url=settings.azure_gpu_base_url or "",
                timeout_seconds=settings.ai_request_timeout_seconds,
                capabilities=DEFAULT_PROVIDER_CAPABILITIES["azure_gpu"],
            ),
            "custom_hosted": ProviderConfig(
                name="custom_hosted",
                enabled=settings.custom_hosted_ai_enabled,
                api_key=settings.custom_hosted_ai_api_key,
                model=settings.custom_hosted_ai_model,
                base_url=settings.custom_hosted_ai_base_url or "",
                timeout_seconds=settings.ai_request_timeout_seconds,
                capabilities=DEFAULT_PROVIDER_CAPABILITIES["custom_hosted"],
            ),
        }

    @staticmethod
    def create_adapter(
        config: ProviderConfig, *, known_secrets: Iterable[str] = ()
    ) -> BaseAIProviderAdapter:
        mapping: dict[str, type[BaseAIProviderAdapter]] = {
            "openrouter": OpenRouterAdapter,
            "groq": GroqAdapter,
            "cerebras": CerebrasAdapter,
            "cloudflare": CloudflareWorkersAIAdapter,
            "aws_gpu": DisabledHostedGPUAdapter,
            "azure_gpu": DisabledHostedGPUAdapter,
            "custom_hosted": DisabledHostedGPUAdapter,
        }
        adapter_cls = mapping.get(config.name)
        if adapter_cls is None:
            raise ValueError(f"Unsupported AI provider adapter: {config.name!r}")
        return adapter_cls(config, known_secrets=known_secrets)


class AIProviderRegistry:
    """In-memory registry holding primary cloud adapters & optional disabled GPU stubs."""

    def __init__(self, adapters: dict[str, BaseAIProviderAdapter]) -> None:
        self._adapters = dict(adapters)

    @classmethod
    def from_settings(cls, settings: Settings) -> AIProviderRegistry:
        configs = AIProviderFactory.build_configs(settings)
        secrets = collect_secret_values(cfg.api_key for cfg in configs.values())
        adapters = {
            name: AIProviderFactory.create_adapter(cfg, known_secrets=secrets)
            for name, cfg in configs.items()
        }
        return cls(adapters)

    def get(self, name: str) -> BaseAIProviderAdapter | None:
        return self._adapters.get(name)

    def all_adapters(self) -> list[BaseAIProviderAdapter]:
        return list(self._adapters.values())
