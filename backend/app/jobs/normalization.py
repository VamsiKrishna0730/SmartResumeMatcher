from __future__ import annotations

import hashlib
import re
from datetime import UTC, date, datetime

from app.jobs.models import (
    ExtractedJobPosting,
    JobQualityReport,
    JobRiskCategory,
    JobRiskIndicator,
    JobSourceAttribution,
    JobWorkflowStatus,
    NormalizedJobRecord,
)
from app.jobs.security import canonicalize_url

_LEGAL_SUFFIX_RE = re.compile(
    r"\b(pvt\.?\s*ltd\.?|private\s+limited|limited|ltd\.?|inc\.?|llc|llp|corp\.?|corporation|"
    r"technologies|systems|solutions)\b",
    re.IGNORECASE,
)


def normalize_company_name(name: str | None) -> str:
    if not name:
        return "unknown"
    stripped = _LEGAL_SUFFIX_RE.sub("", name.lower())
    cleaned = re.sub(r"[^a-z0-9\s]", " ", stripped)
    return " ".join(cleaned.split()) or name.strip().lower()


def normalize_job_title(title: str | None) -> str:
    if not title:
        return "untitled"
    cleaned = re.sub(r"[^a-z0-9+#.\s]", " ", title.lower())
    return " ".join(cleaned.split()) or title.strip().lower()


def compute_job_fingerprint(posting: ExtractedJobPosting) -> tuple[str, str]:
    """Compute distinct job fingerprint and broader repost group key cleanly."""
    comp_norm = normalize_company_name(posting.company_name)
    title_norm = normalize_job_title(posting.job_title)
    loc_norm = (posting.location.city or posting.location.work_arrangement.value).lower()
    canonical_url = canonicalize_url(posting.application_url) if posting.application_url else ""

    # Distinct opening key preserves external job ID or canonical URL path or city+reqs
    repost_raw = f"{comp_norm}|{title_norm}|{loc_norm}|{posting.employment_type.value.lower()}"
    repost_group_key = hashlib.sha256(repost_raw.encode("utf-8")).hexdigest()[:24]

    if canonical_url:
        fp_raw = f"{comp_norm}|{title_norm}|{loc_norm}|{canonical_url}"
    elif posting.external_job_id and not posting.external_job_id.startswith("tg:"):
        fp_raw = f"{comp_norm}|{title_norm}|{posting.external_job_id}"
    else:
        skills_sig = ",".join(sorted(s.lower() for s in posting.skills.mandatory_skills))
        fp_raw = f"{repost_raw}|{skills_sig}"

    job_fingerprint = hashlib.sha256(fp_raw.encode("utf-8")).hexdigest()
    return job_fingerprint, repost_group_key


class JobQualityAnalyzer:
    """Explainable job quality & risk evaluator avoiding false fraud labels."""

    _PAYMENT_RE = re.compile(
        r"\b(registration\s+fee|security\s+deposit|pay\s+(?:rs|inr|\$)?\s*\d+|training\s+fee)\b",
        re.IGNORECASE,
    )
    _SENSITIVE_DATA_RE = re.compile(
        r"\b(aadhaar|pan\s+card|bank\s+account\s+number|cvv|otp|passport\s+scan\s+required\s+before)\b",
        re.IGNORECASE,
    )
    _SHORTENER_RE = re.compile(r"https?://(?:bit\.ly|tinyurl\.com|t\.co|rb\.gy)/", re.IGNORECASE)

    def analyze(
        self, posting: ExtractedJobPosting, *, reference_date: date | None = None
    ) -> JobQualityReport:
        today = reference_date or date.today()
        risks: list[JobRiskIndicator] = []
        penalty = 0.0

        if not posting.company_name:
            risks.append(
                JobRiskIndicator(
                    category=JobRiskCategory.MISSING_COMPANY,
                    severity="warning",
                    message="Company name could not be confirmed from the announcement.",
                    evidence="company_name is missing",
                )
            )
            penalty += 15.0

        if not posting.application_url:
            risks.append(
                JobRiskIndicator(
                    category=JobRiskCategory.MISSING_APPLICATION_URL,
                    severity="info",
                    message="Direct application destination link is unavailable.",
                    evidence="application_url is missing",
                )
            )
            penalty += 10.0
        elif self._SHORTENER_RE.search(posting.application_url):
            risks.append(
                JobRiskIndicator(
                    category=JobRiskCategory.UNVERIFIED_LINK,
                    severity="warning",
                    message=(
                        "Application uses a shortened URL whose destination should be verified."
                    ),
                    evidence=posting.application_url,
                )
            )
            penalty += 12.0

        if posting.application_deadline and posting.application_deadline < today:
            risks.append(
                JobRiskIndicator(
                    category=JobRiskCategory.EXPIRED_DEADLINE,
                    severity="warning",
                    message=f"Application deadline ({posting.application_deadline}) has passed.",
                    evidence=str(posting.application_deadline),
                )
            )
            penalty += 20.0

        comp = posting.compensation
        if (
            comp.salary_min is not None
            and comp.salary_max is not None
            and comp.salary_min > comp.salary_max
        ):
            risks.append(
                JobRiskIndicator(
                    category=JobRiskCategory.INCONSISTENT_SALARY,
                    severity="warning",
                    message="Minimum salary exceeds maximum salary.",
                    evidence=f"{comp.salary_min} > {comp.salary_max}",
                )
            )
            penalty += 10.0

        pay_m = self._PAYMENT_RE.search(posting.job_description)
        if pay_m:
            risks.append(
                JobRiskIndicator(
                    category=JobRiskCategory.SUSPICIOUS_PAYMENT_REQUEST,
                    severity="high",
                    message="Announcement mentions upfront fees or deposits; review carefully.",
                    evidence=pay_m.group(0),
                )
            )
            penalty += 30.0

        pii_m = self._SENSITIVE_DATA_RE.search(posting.job_description)
        if pii_m:
            risks.append(
                JobRiskIndicator(
                    category=JobRiskCategory.UNNECESSARY_PERSONAL_DATA_REQUEST,
                    severity="high",
                    message=("Requests sensitive personal ID or banking info unusually early."),
                    evidence=pii_m.group(0),
                )
            )
            penalty += 25.0

        if len(posting.job_description.strip()) < 60:
            risks.append(
                JobRiskIndicator(
                    category=JobRiskCategory.INCOMPLETE_DESCRIPTION,
                    severity="info",
                    message="Job description is brief and lacks detailed responsibilities.",
                    evidence=f"{len(posting.job_description.strip())} chars",
                )
            )
            penalty += 10.0

        score = max(0.0, round(100.0 - penalty, 1))
        caution = any(r.severity == "high" for r in risks) or len(risks) >= 3
        return JobQualityReport(
            quality_score=score,
            risk_indicators=risks,
            requires_candidate_caution=caution,
        )


class JobNormalizer:
    """Converts ExtractedJobPosting into normalized, quality-scored records."""

    def __init__(self, *, quality_analyzer: JobQualityAnalyzer | None = None) -> None:
        self.quality_analyzer = quality_analyzer or JobQualityAnalyzer()

    def normalize(
        self, posting: ExtractedJobPosting, *, reference_date: date | None = None
    ) -> NormalizedJobRecord:
        today = reference_date or date.today()
        fp, repost_key = compute_job_fingerprint(posting)
        canon_url = canonicalize_url(posting.application_url) if posting.application_url else None
        is_expired = bool(posting.application_deadline and posting.application_deadline < today)
        quality = self.quality_analyzer.analyze(posting, reference_date=today)

        return NormalizedJobRecord(
            job_id=posting.job_id,
            job_fingerprint=fp,
            repost_group_key=repost_key,
            canonical_company=normalize_company_name(posting.company_name),
            canonical_title=normalize_job_title(posting.job_title),
            extracted=posting,
            canonical_application_url=canon_url,
            workflow_status=(
                JobWorkflowStatus.EXPIRED if is_expired else JobWorkflowStatus.JOB_NORMALIZED
            ),
            is_expired=is_expired,
            source_attributions=[
                JobSourceAttribution(
                    source_platform=posting.original_source,
                    source_reference=posting.source_reference,
                    external_job_id=posting.external_job_id,
                    canonical_url=canon_url,
                    observed_at=datetime.now(UTC),
                )
            ],
            quality_report=quality,
            resume_generation_unlocked=False,
        )


class JobDeduplicationService:
    """Detects exact duplicates across platforms, updated listings, and reposts."""

    def deduplicate(
        self,
        incoming: NormalizedJobRecord,
        existing_jobs: list[NormalizedJobRecord],
    ) -> NormalizedJobRecord:
        # 1. Exact fingerprint match (cross-platform duplicate or updated listing)
        for existing in existing_jobs:
            if existing.job_fingerprint == incoming.job_fingerprint:
                merged_sources = list(existing.source_attributions)
                for attr in incoming.source_attributions:
                    if not any(
                        a.source_platform == attr.source_platform
                        and a.source_reference == attr.source_reference
                        for a in merged_sources
                    ):
                        merged_sources.append(attr)
                existing.source_attributions = merged_sources

                deadline_changed = (
                    incoming.extracted.application_deadline
                    != existing.extracted.application_deadline
                )
                salary_changed = (
                    incoming.extracted.compensation.lpa_min
                    != existing.extracted.compensation.lpa_min
                    or incoming.extracted.compensation.salary_min
                    != existing.extracted.compensation.salary_min
                )
                is_update = deadline_changed or salary_changed
                if is_update:
                    existing.extracted = incoming.extracted.model_copy(
                        update={"job_id": existing.job_id}
                    )
                    existing.is_updated_listing = True

                return incoming.model_copy(
                    update={
                        "is_duplicate": True,
                        "is_updated_listing": is_update,
                        "duplicate_of_job_id": existing.job_id,
                        "source_attributions": merged_sources,
                    }
                )

        # 2. Repost check (same company + title + location/type across different URL or date)
        for existing in existing_jobs:
            if existing.repost_group_key == incoming.repost_group_key:
                # Only classify as repost if same URL/source OR matching mandatory skills overlap
                s1 = set(existing.extracted.skills.mandatory_skills)
                s2 = set(incoming.extracted.skills.mandatory_skills)
                if not s1 or not s2 or len(s1 & s2) >= max(1, min(len(s1), len(s2)) // 2):
                    return incoming.model_copy(
                        update={
                            "is_repost": True,
                            "duplicate_of_job_id": existing.job_id,
                        }
                    )

        return incoming
