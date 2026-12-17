from __future__ import annotations

import json
import re
from typing import Any, TypeVar

from pydantic import BaseModel, Field, ValidationError

TModel = TypeVar("TModel", bound=BaseModel)

_CODE_FENCE_PATTERN = re.compile(r"^```(?:json)?\s*|\s*```$", re.IGNORECASE | re.MULTILINE)
_TRAILING_COMMA_PATTERN = re.compile(r",(\s*[}\]])")


class StructuredValidationError(Exception):
    """Raised when an AI response fails JSON extraction, bounded repair, or schema checks."""

    def __init__(self, message: str, *, reason: str = "invalid_json") -> None:
        super().__init__(message)
        self.message = message
        self.reason = reason


class SourceReference(BaseModel):
    """Links extracted claims back to candidate-supplied or JD source evidence."""

    source_type: str
    source_id: str | None = None
    excerpt: str | None = None


class ExtractedClaim(BaseModel):
    """Unverified AI extraction requiring explicit candidate confirmation before Career Memory."""

    field_name: str
    value: Any
    verified_status: str = "extracted_unverified"
    confidence: float = Field(default=0.5, ge=0.0, le=1.0)
    source_reference: SourceReference | None = None


class MissingInformationItem(BaseModel):
    """Explicit gap identified by AI without inventing values."""

    placeholder_key: str
    prompt_question: str
    severity: str = "required_for_accuracy"


class SeparatedCareerOutput[T: BaseModel](BaseModel):
    """Strict boundary envelope separating verified facts from unverified extractions & tips."""

    verified_candidate_facts: list[str] = Field(default_factory=list)
    extracted_unverified_information: list[ExtractedClaim] = Field(default_factory=list)
    ai_recommendations: list[str] = Field(default_factory=list)
    missing_information: list[MissingInformationItem] = Field(default_factory=list)
    candidate_confirmation_required: bool = True
    payload: T | None = None


def _extract_balanced_json_fragment(text: str) -> str | None:
    start_obj = text.find("{")
    start_arr = text.find("[")
    candidates = [idx for idx in (start_obj, start_arr) if idx != -1]
    if not candidates:
        return None
    start = min(candidates)
    open_ch = text[start]
    close_ch = "}" if open_ch == "{" else "]"
    depth = 0
    in_str = False
    escaped = False

    for idx in range(start, len(text)):
        ch = text[idx]
        if in_str:
            if escaped:
                escaped = False
            elif ch == "\\":
                escaped = True
            elif ch == '"':
                in_str = False
            continue
        if ch == '"':
            in_str = True
        elif ch == open_ch:
            depth += 1
        elif ch == close_ch:
            depth -= 1
            if depth == 0:
                return text[start : idx + 1]
    return None


def _bounded_repair_json(raw: str) -> str:
    stripped = _CODE_FENCE_PATTERN.sub("", raw.strip()).strip()
    fragment = _extract_balanced_json_fragment(stripped)
    candidate = fragment if fragment is not None else stripped
    return _TRAILING_COMMA_PATTERN.sub(r"\1", candidate)


class StructuredResponseValidator:
    """Parses, repairs once in a bounded way, and validates structured AI JSON payloads."""

    def parse_json(self, raw_text: str) -> dict[str, Any] | list[Any]:
        text = raw_text.strip()
        if not text:
            raise StructuredValidationError("AI response is empty.", reason="empty_response")

        # 1. Strict direct parse
        try:
            parsed = json.loads(text)
            if isinstance(parsed, (dict, list)):
                return parsed
            raise StructuredValidationError(
                "AI response root JSON value must be an object or array.",
                reason="invalid_json",
            )
        except json.JSONDecodeError:
            pass

        # 2. Bounded single-pass markdown fence / trailing-comma repair
        repaired = _bounded_repair_json(text)
        try:
            parsed = json.loads(repaired)
            if isinstance(parsed, (dict, list)):
                return parsed
            raise StructuredValidationError(
                "Repaired AI response root JSON value must be an object or array.",
                reason="invalid_json",
            )
        except json.JSONDecodeError as exc:
            raise StructuredValidationError(
                f"Malformed JSON in AI response: {exc.msg}",
                reason="invalid_json",
            ) from exc

    def validate_model(self, raw_text: str, schema_cls: type[TModel]) -> TModel:
        data = self.parse_json(raw_text)
        try:
            return schema_cls.model_validate(data)
        except ValidationError as exc:
            raise StructuredValidationError(
                f"AI response failed schema validation for {schema_cls.__name__}: "
                f"{exc.error_count()} validation issue(s).",
                reason="schema_validation_failed",
            ) from exc
