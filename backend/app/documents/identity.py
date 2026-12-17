from __future__ import annotations

import difflib
import re

from app.documents.models import (
    CandidateIdentityContext,
    IdentityVerificationResult,
    IdentityVerificationStatus,
)

_NON_ALPHA_RE = re.compile(r"[^a-z\s]")


def _normalize_name(raw: str) -> str:
    cleaned = _NON_ALPHA_RE.sub(" ", raw.lower())
    return " ".join(cleaned.split())


def _tokenize_name(normalized: str) -> list[str]:
    return [tok for tok in normalized.split() if tok]


def _initials_match(tokens_a: list[str], tokens_b: list[str]) -> bool:
    """Handle initials such as 'G. Rao' vs 'Ganesh Rao' or 'Ganesh K Rao'."""
    if not tokens_a or not tokens_b:
        return False
    longer, shorter = (
        (tokens_a, tokens_b) if len(tokens_a) >= len(tokens_b) else (tokens_b, tokens_a)
    )
    if (
        shorter[-1] != longer[-1]
        and difflib.SequenceMatcher(None, shorter[-1], longer[-1]).ratio() < 0.85
    ):
        return False
    for idx, tok in enumerate(shorter[:-1]):
        if idx >= len(longer) - 1:
            return False
        target = longer[idx]
        if tok == target:
            continue
        if len(tok) == 1 and target.startswith(tok):
            continue
        if len(target) == 1 and tok.startswith(target):
            continue
        return False
    return True


def verify_document_identity(
    *,
    context: CandidateIdentityContext | None,
    extracted_names: list[str],
    extracted_emails: list[str],
) -> IdentityVerificationResult:
    """Compare extracted identity fields with verified candidate profile without false positives."""
    cleaned_names = [n.strip() for n in extracted_names if n and n.strip()]
    cleaned_emails = [e.strip().lower() for e in extracted_emails if e and e.strip()]

    if context is None or not context.full_name.strip():
        return IdentityVerificationResult(
            status=IdentityVerificationStatus.INSUFFICIENT_INFORMATION,
            extracted_names=cleaned_names,
            extracted_emails=cleaned_emails,
            ingestion_blocked=False,
            requires_manual_review=True,
            explanation="No verified candidate identity context provided for comparison.",
        )

    email_matched: bool | None = None
    if context.email and cleaned_emails:
        email_matched = context.email.strip().lower() in cleaned_emails

    if not cleaned_names and email_matched is None:
        return IdentityVerificationResult(
            status=IdentityVerificationStatus.INSUFFICIENT_INFORMATION,
            extracted_names=cleaned_names,
            extracted_emails=cleaned_emails,
            ingestion_blocked=False,
            requires_manual_review=True,
            explanation="Document did not yield a readable candidate name or email.",
        )

    candidate_names = [context.full_name, *context.alternative_names]
    best_similarity = 0.0
    matched_via_initials = False

    for cand in candidate_names:
        norm_cand = _normalize_name(cand)
        cand_tokens = _tokenize_name(norm_cand)
        sorted_cand = " ".join(sorted(cand_tokens))
        for doc_name in cleaned_names:
            norm_doc = _normalize_name(doc_name)
            doc_tokens = _tokenize_name(norm_doc)
            sorted_doc = " ".join(sorted(doc_tokens))

            direct_ratio = difflib.SequenceMatcher(None, norm_cand, norm_doc).ratio()
            sorted_ratio = difflib.SequenceMatcher(None, sorted_cand, sorted_doc).ratio()
            best_similarity = max(best_similarity, direct_ratio, sorted_ratio)

            if _initials_match(cand_tokens, doc_tokens):
                matched_via_initials = True

    rounded_sim = round(best_similarity, 4)

    if email_matched is False and best_similarity < 0.75:
        return IdentityVerificationResult(
            status=IdentityVerificationStatus.MISMATCH,
            name_similarity=rounded_sim,
            email_matched=False,
            extracted_names=cleaned_names,
            extracted_emails=cleaned_emails,
            ingestion_blocked=True,
            requires_manual_review=True,
            explanation=(
                "Document candidate name and email conflict with verified candidate profile; "
                "blocked from automatic Career Memory ingestion."
            ),
        )

    if best_similarity >= 0.92 or (matched_via_initials and email_matched is not False):
        return IdentityVerificationResult(
            status=IdentityVerificationStatus.MATCHED,
            name_similarity=rounded_sim,
            email_matched=email_matched,
            extracted_names=cleaned_names,
            extracted_emails=cleaned_emails,
            ingestion_blocked=False,
            requires_manual_review=False,
            explanation="Extracted candidate identity matches verified candidate context.",
        )

    if best_similarity >= 0.75 or email_matched is True:
        return IdentityVerificationResult(
            status=IdentityVerificationStatus.POSSIBLE_MATCH,
            name_similarity=rounded_sim,
            email_matched=email_matched,
            extracted_names=cleaned_names,
            extracted_emails=cleaned_emails,
            ingestion_blocked=False,
            requires_manual_review=True,
            explanation=(
                "Minor formatting or OCR spelling variation detected; candidate review recommended "
                "before merging into Career Memory."
            ),
        )

    if best_similarity >= 0.60:
        return IdentityVerificationResult(
            status=IdentityVerificationStatus.REVIEW_REQUIRED,
            name_similarity=rounded_sim,
            email_matched=email_matched,
            extracted_names=cleaned_names,
            extracted_emails=cleaned_emails,
            ingestion_blocked=False,
            requires_manual_review=True,
            explanation="Uncertain identity match; manual candidate verification required.",
        )

    return IdentityVerificationResult(
        status=IdentityVerificationStatus.MISMATCH,
        name_similarity=rounded_sim,
        email_matched=email_matched,
        extracted_names=cleaned_names,
        extracted_emails=cleaned_emails,
        ingestion_blocked=True,
        requires_manual_review=True,
        explanation=(
            "Extracted document name differs significantly from verified candidate identity; "
            "automatic Career Memory ingestion blocked."
        ),
    )
