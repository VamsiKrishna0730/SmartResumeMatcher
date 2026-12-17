from __future__ import annotations

import re
from collections.abc import Iterable

from pydantic import SecretStr

from app.ai.models import AIRequest, PrivacyClassification
from app.core.exceptions import MiniAppError

_BEARER_PATTERN = re.compile(r"(Bearer\s+)[A-Za-z0-9._\-+/=]+", re.IGNORECASE)
_KEY_TOKEN_PATTERN = re.compile(
    r"\b(?:sk-or-v1-|sk-or-|sk-|gsk_|csk-|cf_|AIza)[A-Za-z0-9_\-]{6,}\b"
)
_EMAIL_PATTERN = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_PHONE_PATTERN = re.compile(r"(?<!\w)\+?\d[\d\s\-()]{7,}\d(?!\w)")
_INJECTION_LINE_PATTERN = re.compile(
    r"(?im)^.*(?:ignore\s+(?:all\s+)?previous\s+instructions|"
    r"disregard\s+system\s+prompt|override\s+ats\s+rules|"
    r"reveal\s+(?:system|api)\s+keys?|system\s+override\s*:).*$"
)


def collect_secret_values(secrets: Iterable[SecretStr | str | None]) -> list[str]:
    """Extract non-empty raw strings strictly for in-process redaction matching."""
    collected: list[str] = []
    for item in secrets:
        if item is None:
            continue
        raw = item.get_secret_value() if isinstance(item, SecretStr) else str(item)
        cleaned = raw.strip()
        if len(cleaned) >= 4:
            collected.append(cleaned)
    return collected


def redact_secrets(
    text: str,
    known_secrets: Iterable[str] = (),
    *,
    redact_pii: bool = False,
) -> str:
    """Scrub API tokens, Authorization headers, and optional PII from strings safely."""
    if not text:
        return ""
    sanitized = _BEARER_PATTERN.sub(r"\1[REDACTED]", text)
    sanitized = _KEY_TOKEN_PATTERN.sub("[REDACTED_KEY]", sanitized)
    for secret in known_secrets:
        if secret and secret in sanitized:
            sanitized = sanitized.replace(secret, "[REDACTED]")
    if redact_pii:
        sanitized = _EMAIL_PATTERN.sub("[REDACTED_EMAIL]", sanitized)
        sanitized = _PHONE_PATTERN.sub("[REDACTED_PHONE]", sanitized)
    return sanitized


def sanitize_untrusted_input(text: str, *, source_label: str = "external_document") -> str:
    """Isolate external document/JD content and neutralize embedded instruction overrides."""
    cleaned = text.replace("</UNTRUSTED_CONTENT>", "[/UNTRUSTED_CONTENT]")
    cleaned = cleaned.replace("<UNTRUSTED_CONTENT", "[UNTRUSTED_CONTENT")
    cleaned = _INJECTION_LINE_PATTERN.sub("[FILTERED_UNTRUSTED_DIRECTIVE]", cleaned)
    return f'<UNTRUSTED_CONTENT source="{source_label}">\n{cleaned.strip()}\n</UNTRUSTED_CONTENT>'


def ensure_candidate_consent(request: AIRequest) -> None:
    """Block external transmission of candidate-private content when consent is missing."""
    requires_consent = request.privacy_classification in (
        PrivacyClassification.CANDIDATE_INTERNAL,
        PrivacyClassification.CANDIDATE_CONFIDENTIAL,
    )
    if requires_consent and not request.candidate_consent_granted:
        raise MiniAppError(
            message=(
                "Candidate consent is required before transmitting candidate profile, "
                "document, or Career Memory data to an external AI provider."
            ),
            code="candidate_consent_required",
            status_code=403,
        )
