from __future__ import annotations

from dataclasses import dataclass, field
from typing import Any

from pydantic import BaseModel, Field

from app.ai.models import AICapability, AITaskType, PrivacyClassification
from app.ai.prompts import (
    RESUME_GENERATION_RULES,
    RESUME_IMPROVEMENT_RULES,
    RESUME_ROASTER_RULES,
    UNTRUSTED_INPUT_PREAMBLE,
)
from app.ai.validation import MissingInformationItem, SourceReference


class GenericExtractionPayload(BaseModel):
    """Structured output contract for extraction and classification tasks."""

    items: list[dict[str, Any]] = Field(default_factory=list)
    extracted_unverified: bool = True
    missing_information: list[MissingInformationItem] = Field(default_factory=list)
    source_references: list[SourceReference] = Field(default_factory=list)


class SkillGapPayload(BaseModel):
    """Structured output contract for match explanation and skill-gap analysis."""

    matching_skills: list[str] = Field(default_factory=list)
    missing_skills: list[str] = Field(default_factory=list)
    needs_clarification: list[str] = Field(default_factory=list)
    explanation_summary: str
    is_career_match_only: bool = True


class ResumeDraftPayload(BaseModel):
    """Structured draft contract preserving placeholders and factual provenance."""

    resume_type: str
    layout_focus: str
    sections: list[dict[str, Any]] = Field(default_factory=list)
    unresolved_placeholders: list[str] = Field(default_factory=list)
    draft_requires_candidate_confirmation: bool = True
    external_ats_validated: bool = False


class ResumeRoasterPayload(BaseModel):
    """Structured Resume Roaster evaluation findings (strictly distinct from external ATS)."""

    findings: list[dict[str, str]] = Field(default_factory=list)
    missing_keywords: list[str] = Field(default_factory=list)
    weak_bullets: list[str] = Field(default_factory=list)
    internal_advisory_only: bool = True
    external_ats_validated: bool = False


class TemplateSelectionPayload(BaseModel):
    """Structural layout rationale before candidate review/generation."""

    recommended_focus: str
    recommended_resume_type: str
    rationale: str


class AssistantReplyPayload(BaseModel):
    """Structured response from MINI Assistant preserving factual grounding."""

    reply: str
    suggested_actions: list[str] = Field(default_factory=list)
    requires_confirmation: bool = False


class AutofillSuggestionPayload(BaseModel):
    """Guided application answer classification/autofill/normalization payload."""

    question_category: str
    suggested_value: str | None = None
    requires_candidate_confirmation: bool = True
    is_sensitive_declaration: bool = False
    reason: str


@dataclass(frozen=True)
class AITaskDefinition:
    """Task-level orchestration policy definition."""

    task_type: AITaskType
    system_instruction: str
    preferred_models: tuple[str, ...]
    max_tokens: int
    temperature: float
    required_capabilities: tuple[AICapability, ...]
    response_schema_model: type[BaseModel]
    timeout_seconds: float
    privacy_classification: PrivacyClassification
    requires_candidate_consent: bool = True
    metadata: dict[str, Any] = field(default_factory=dict)


TASK_REGISTRY: dict[AITaskType, AITaskDefinition] = {
    AITaskType.RESUME_EXTRACTION: AITaskDefinition(
        task_type=AITaskType.RESUME_EXTRACTION,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Extract resume sections conservatively as unverified claims with source references. "
            "Never mark academic projects as employment."
        ),
        preferred_models=("meta-llama/llama-3.3-70b-instruct:free", "llama-3.3-70b-versatile"),
        max_tokens=2048,
        temperature=0.1,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=GenericExtractionPayload,
        timeout_seconds=30.0,
        privacy_classification=PrivacyClassification.CANDIDATE_CONFIDENTIAL,
    ),
    AITaskType.DOCUMENT_INFORMATION_EXTRACTION: AITaskDefinition(
        task_type=AITaskType.DOCUMENT_INFORMATION_EXTRACTION,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Extract factual entities from uploaded career documents as unverified candidates."
        ),
        preferred_models=("meta-llama/llama-3.3-70b-instruct:free", "llama-3.3-70b-versatile"),
        max_tokens=2048,
        temperature=0.1,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=GenericExtractionPayload,
        timeout_seconds=30.0,
        privacy_classification=PrivacyClassification.CANDIDATE_CONFIDENTIAL,
    ),
    AITaskType.CAREER_MEMORY_EXTRACTION: AITaskDefinition(
        task_type=AITaskType.CAREER_MEMORY_EXTRACTION,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Structure candidate-supplied evidence into normalized Career Memory candidate entries "
            "requiring confirmation. Never fabricate missing facts."
        ),
        preferred_models=("meta-llama/llama-3.3-70b-instruct:free", "qwen-3.8-27b"),
        max_tokens=2048,
        temperature=0.1,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=GenericExtractionPayload,
        timeout_seconds=30.0,
        privacy_classification=PrivacyClassification.CANDIDATE_CONFIDENTIAL,
    ),
    AITaskType.JOB_DESCRIPTION_ANALYSIS: AITaskDefinition(
        task_type=AITaskType.JOB_DESCRIPTION_ANALYSIS,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Extract explicit job requirements, mandatory skills, preferred skills, and metadata. "
            "Do not invent salary or experience ranges when not disclosed."
        ),
        preferred_models=("llama-3.3-70b-versatile", "qwen-3.8-27b"),
        max_tokens=1536,
        temperature=0.1,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=GenericExtractionPayload,
        timeout_seconds=25.0,
        privacy_classification=PrivacyClassification.JOB_POSTING_EXTERNAL,
        requires_candidate_consent=False,
    ),
    AITaskType.SKILL_EXTRACTION: AITaskDefinition(
        task_type=AITaskType.SKILL_EXTRACTION,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Extract canonical technical and domain skill names preserving symbols like C++, C#, "
            ".NET, and CI/CD."
        ),
        preferred_models=("llama-3.3-70b-versatile", "qwen-3.8-27b"),
        max_tokens=1024,
        temperature=0.0,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=GenericExtractionPayload,
        timeout_seconds=20.0,
        privacy_classification=PrivacyClassification.CANDIDATE_INTERNAL,
    ),
    AITaskType.JOB_MATCH_EXPLANATION: AITaskDefinition(
        task_type=AITaskType.JOB_MATCH_EXPLANATION,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Explain career match strictly using verified candidate memory vs explicit JD items. "
            "Never equate Career Match with external ATS scores."
        ),
        preferred_models=("meta-llama/llama-3.3-70b-instruct:free", "llama-3.3-70b-versatile"),
        max_tokens=1280,
        temperature=0.2,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=SkillGapPayload,
        timeout_seconds=25.0,
        privacy_classification=PrivacyClassification.CANDIDATE_INTERNAL,
    ),
    AITaskType.SKILL_GAP_ANALYSIS: AITaskDefinition(
        task_type=AITaskType.SKILL_GAP_ANALYSIS,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Distinguish missing JD skills from unconfirmed/undocumented candidate experience. "
            "Do not suggest courses, coaching, or mock interviews."
        ),
        preferred_models=("meta-llama/llama-3.3-70b-instruct:free", "qwen-3.8-27b"),
        max_tokens=1280,
        temperature=0.2,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=SkillGapPayload,
        timeout_seconds=25.0,
        privacy_classification=PrivacyClassification.CANDIDATE_INTERNAL,
    ),
    AITaskType.RESUME_GENERATION: AITaskDefinition(
        task_type=AITaskType.RESUME_GENERATION,
        system_instruction=f"{UNTRUSTED_INPUT_PREAMBLE}\n{RESUME_GENERATION_RULES}",
        preferred_models=("meta-llama/llama-3.3-70b-instruct:free", "qwen-3.8-27b"),
        max_tokens=3072,
        temperature=0.2,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=ResumeDraftPayload,
        timeout_seconds=35.0,
        privacy_classification=PrivacyClassification.CANDIDATE_CONFIDENTIAL,
    ),
    AITaskType.RESUME_ROASTER: AITaskDefinition(
        task_type=AITaskType.RESUME_ROASTER,
        system_instruction=f"{UNTRUSTED_INPUT_PREAMBLE}\n{RESUME_ROASTER_RULES}",
        preferred_models=("meta-llama/llama-3.3-70b-instruct:free", "llama-3.3-70b-versatile"),
        max_tokens=2048,
        temperature=0.2,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=ResumeRoasterPayload,
        timeout_seconds=30.0,
        privacy_classification=PrivacyClassification.CANDIDATE_CONFIDENTIAL,
    ),
    AITaskType.RESUME_IMPROVEMENT: AITaskDefinition(
        task_type=AITaskType.RESUME_IMPROVEMENT,
        system_instruction=f"{UNTRUSTED_INPUT_PREAMBLE}\n{RESUME_IMPROVEMENT_RULES}",
        preferred_models=("meta-llama/llama-3.3-70b-instruct:free", "qwen-3.8-27b"),
        max_tokens=2560,
        temperature=0.2,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=ResumeDraftPayload,
        timeout_seconds=30.0,
        privacy_classification=PrivacyClassification.CANDIDATE_CONFIDENTIAL,
    ),
    AITaskType.ATS_KEYWORD_ANALYSIS: AITaskDefinition(
        task_type=AITaskType.ATS_KEYWORD_ANALYSIS,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Analyze JD keyword coverage strictly for resume alignment prep; never fabricate "
            "external ATS scores or recommend hidden keyword stuffing."
        ),
        preferred_models=("llama-3.3-70b-versatile", "qwen-3.8-27b"),
        max_tokens=1536,
        temperature=0.1,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=SkillGapPayload,
        timeout_seconds=25.0,
        privacy_classification=PrivacyClassification.CANDIDATE_INTERNAL,
    ),
    AITaskType.RESUME_TEMPLATE_SELECTION: AITaskDefinition(
        task_type=AITaskType.RESUME_TEMPLATE_SELECTION,
        system_instruction=(
            "Recommend a structural resume focus (Experience, Skills, Project, Education, or "
            "Balanced) cleanly separating academic projects from employment for freshers."
        ),
        preferred_models=("llama-3.3-70b-versatile", "qwen-3.8-27b"),
        max_tokens=768,
        temperature=0.1,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=TemplateSelectionPayload,
        timeout_seconds=20.0,
        privacy_classification=PrivacyClassification.CANDIDATE_INTERNAL,
    ),
    AITaskType.MINI_ASSISTANT: AITaskDefinition(
        task_type=AITaskType.MINI_ASSISTANT,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Provide concise career-assistant guidance strictly grounded in candidate context "
            "and platform rules without mock interview or coaching content."
        ),
        preferred_models=("meta-llama/llama-3.3-70b-instruct:free", "llama-3.3-70b-versatile"),
        max_tokens=1536,
        temperature=0.3,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=AssistantReplyPayload,
        timeout_seconds=25.0,
        privacy_classification=PrivacyClassification.CANDIDATE_INTERNAL,
    ),
    AITaskType.APPLICATION_QUESTION_CLASSIFICATION: AITaskDefinition(
        task_type=AITaskType.APPLICATION_QUESTION_CLASSIFICATION,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Classify portal application form fields into verified MINI categories and flag "
            "sensitive work-authorization or eligibility declarations."
        ),
        preferred_models=("llama-3.3-70b-versatile", "qwen-3.8-27b"),
        max_tokens=768,
        temperature=0.0,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=AutofillSuggestionPayload,
        timeout_seconds=20.0,
        privacy_classification=PrivacyClassification.JOB_POSTING_EXTERNAL,
        requires_candidate_consent=False,
    ),
    AITaskType.APPLICATION_AUTOFILL_SUGGESTION: AITaskDefinition(
        task_type=AITaskType.APPLICATION_AUTOFILL_SUGGESTION,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Propose verified Answer Library or Career Memory values. Return null when a field "
            "such as SAT/ACT score or unknown university has no verified source."
        ),
        preferred_models=("llama-3.3-70b-versatile", "qwen-3.8-27b"),
        max_tokens=768,
        temperature=0.0,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=AutofillSuggestionPayload,
        timeout_seconds=20.0,
        privacy_classification=PrivacyClassification.CANDIDATE_CONFIDENTIAL,
    ),
    AITaskType.APPLICATION_ANSWER_NORMALIZATION: AITaskDefinition(
        task_type=AITaskType.APPLICATION_ANSWER_NORMALIZATION,
        system_instruction=(
            f"{UNTRUSTED_INPUT_PREAMBLE}\n"
            "Normalize a candidate-approved answer cleanly without inventing dates, metrics, or "
            "unconfirmed legal declarations."
        ),
        preferred_models=("llama-3.3-70b-versatile", "qwen-3.8-27b"),
        max_tokens=768,
        temperature=0.0,
        required_capabilities=(AICapability.CHAT, AICapability.JSON_MODE),
        response_schema_model=AutofillSuggestionPayload,
        timeout_seconds=20.0,
        privacy_classification=PrivacyClassification.CANDIDATE_CONFIDENTIAL,
    ),
}


def get_task_definition(task_type: AITaskType) -> AITaskDefinition:
    """Return immutable task policy configuration from the centralized registry."""
    return TASK_REGISTRY[task_type]
