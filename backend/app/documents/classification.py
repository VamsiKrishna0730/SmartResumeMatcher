from __future__ import annotations

import logging
import re

from pydantic import BaseModel

from app.ai.models import AIMessage, AIRequest, AITaskType, PrivacyClassification
from app.ai.router import CyclicAIRouter
from app.ai.security import sanitize_untrusted_input
from app.core.exceptions import MiniAppError
from app.documents.models import ClassificationResult, DocumentCategory, ExtractionMethod

logger = logging.getLogger("mini.documents.classification")

_RULE_SIGNALS: list[tuple[DocumentCategory, tuple[tuple[str, float], ...]]] = [
    (
        DocumentCategory.SSC_MARKSHEET,
        (
            ("secondary school certificate", 0.6),
            ("ssc", 0.35),
            ("class x", 0.4),
            ("10th standard", 0.45),
            ("matriculation", 0.45),
        ),
    ),
    (
        DocumentCategory.INTERMEDIATE_MARKSHEET,
        (
            ("higher secondary", 0.5),
            ("intermediate", 0.45),
            ("class xii", 0.45),
            ("12th standard", 0.45),
            ("pre-university", 0.45),
        ),
    ),
    (
        DocumentCategory.UNIVERSITY_MARKSHEET,
        (
            ("marksheet", 0.45),
            ("grade sheet", 0.45),
            ("statement of marks", 0.55),
            ("semester", 0.35),
            ("sgpa", 0.45),
            ("cgpa", 0.3),
        ),
    ),
    (
        DocumentCategory.TRANSCRIPT,
        (
            ("official transcript", 0.6),
            ("academic transcript", 0.6),
            ("consolidated grade card", 0.5),
            ("credit hours", 0.25),
        ),
    ),
    (
        DocumentCategory.DEGREE_CERTIFICATE,
        (
            ("conferred the degree", 0.6),
            ("degree certificate", 0.6),
            ("bachelor of technology", 0.4),
            ("master of science", 0.4),
            ("convocation", 0.45),
        ),
    ),
    (
        DocumentCategory.INTERNSHIP_CERTIFICATE,
        (
            ("internship certificate", 0.65),
            ("certificate of internship", 0.65),
            ("worked as an intern", 0.5),
            ("summer intern", 0.4),
            ("winter intern", 0.4),
        ),
    ),
    (
        DocumentCategory.EXPERIENCE_LETTER,
        (
            ("experience letter", 0.65),
            ("experience certificate", 0.6),
            ("relieving letter", 0.6),
            ("to whom it may concern", 0.25),
            ("employment verification", 0.45),
            ("full-time employee", 0.35),
        ),
    ),
    (
        DocumentCategory.OFFER_LETTER,
        (
            ("offer of employment", 0.65),
            ("pleased to offer", 0.6),
            ("offer letter", 0.65),
            ("compensation package", 0.35),
        ),
    ),
    (
        DocumentCategory.PROFESSIONAL_CERTIFICATION,
        (
            ("aws certified", 0.55),
            ("google cloud certified", 0.55),
            ("microsoft certified", 0.55),
            ("credential id", 0.4),
            ("professional certification", 0.55),
            ("solutions architect", 0.35),
        ),
    ),
    (
        DocumentCategory.COURSE_CERTIFICATE,
        (
            ("certificate of completion", 0.55),
            ("has successfully completed the course", 0.6),
            ("coursera", 0.4),
            ("udemy", 0.4),
            ("nptel", 0.45),
        ),
    ),
    (
        DocumentCategory.PROJECT_DOCUMENT,
        (
            ("project report", 0.55),
            ("capstone project", 0.55),
            ("system architecture", 0.35),
            ("problem statement", 0.35),
        ),
    ),
    (
        DocumentCategory.RESUME,
        (
            ("curriculum vitae", 0.55),
            ("resume", 0.3),
            ("cv", 0.25),
            ("technical skills", 0.3),
            ("skills", 0.15),
            ("work experience", 0.35),
            ("experience", 0.2),
            ("education", 0.2),
            ("projects", 0.2),
            ("summary", 0.15),
        ),
    ),
]


class _AIClassificationPayload(BaseModel):
    category: DocumentCategory = DocumentCategory.OTHER
    confidence: float = 0.6
    rationale: str = ""


def classify_document_deterministic(text: str, *, filename: str = "") -> ClassificationResult:
    """Classify document category deterministically from structural & keyword evidence."""
    combined = f"{filename}\n{text}".lower()
    if not text.strip():
        return ClassificationResult(
            category=DocumentCategory.UNKNOWN,
            confidence=0.0,
            method=ExtractionMethod.RULE_BASED,
            evidence=["No readable text available for classification."],
        )

    best_category = DocumentCategory.OTHER
    best_score = 0.0
    best_evidence: list[str] = []

    for category, patterns in _RULE_SIGNALS:
        score = 0.0
        evidence: list[str] = []
        for phrase, weight in patterns:
            if re.search(rf"\b{re.escape(phrase)}\b", combined):
                score += weight
                evidence.append(phrase)
        if score > best_score:
            best_score = score
            best_category = category
            best_evidence = evidence

    if best_score < 0.35:
        return ClassificationResult(
            category=DocumentCategory.OTHER,
            confidence=round(max(0.2, best_score), 2),
            method=ExtractionMethod.RULE_BASED,
            evidence=best_evidence or ["No specialized career document markers matched."],
        )

    return ClassificationResult(
        category=best_category,
        confidence=round(min(0.98, max(0.45, best_score)), 2),
        method=ExtractionMethod.RULE_BASED,
        evidence=best_evidence,
    )


async def classify_document(
    text: str,
    *,
    filename: str = "",
    ai_router: CyclicAIRouter | None = None,
    use_ai_fallback: bool = False,
    consent_granted: bool = False,
    request_id: str = "doc-classify",
) -> ClassificationResult:
    """Classify deterministically first, invoking centralized AI only when ambiguous & permitted."""
    deterministic = classify_document_deterministic(text, filename=filename)
    if (
        deterministic.confidence >= 0.72
        or ai_router is None
        or not use_ai_fallback
        or not consent_granted
        or not text.strip()
    ):
        return deterministic

    safe_excerpt = sanitize_untrusted_input(text[:3500], source_label="document_classification")
    allowed_values = ", ".join(c.value for c in DocumentCategory)
    req = AIRequest(
        request_id=request_id,
        task_type=AITaskType.DOCUMENT_INFORMATION_EXTRACTION,
        privacy_classification=PrivacyClassification.CANDIDATE_INTERNAL,
        candidate_consent_granted=consent_granted,
        require_json=True,
        messages=[
            AIMessage(
                role="user",
                content=(
                    f"Classify the document into one of [{allowed_values}] and return JSON "
                    f'{{"category": "...", "confidence": 0.0..1.0, "rationale": "..."}}.\n\n'
                    f"{safe_excerpt}"
                ),
            )
        ],
    )
    try:
        ai_res = await ai_router.execute(req, response_model=_AIClassificationPayload)
        payload = _AIClassificationPayload.model_validate(ai_res.structured_data or {})
        return ClassificationResult(
            category=payload.category,
            confidence=round(max(0.0, min(1.0, payload.confidence)), 2),
            method=ExtractionMethod.AI_ASSISTED,
            evidence=[
                *deterministic.evidence,
                payload.rationale or f"AI assisted ({ai_res.provider_used})",
            ],
        )
    except (MiniAppError, Exception) as exc:
        logger.info("AI fallback classification skipped (%s); using rules", type(exc).__name__)
        return deterministic
