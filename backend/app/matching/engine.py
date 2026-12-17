from __future__ import annotations

import logging
from datetime import date
from typing import Protocol

from pydantic import BaseModel

from app.ai.models import AIMessage, AIRequest, AITaskType, PrivacyClassification
from app.ai.router import CyclicAIRouter
from app.ai.security import sanitize_untrusted_input
from app.core.exceptions import MiniAppError
from app.jobs.models import (
    EmploymentType,
    ExperienceLevel,
    ExtractedJobPosting,
    NormalizedJobRecord,
    WorkArrangement,
)
from app.matching.eligibility import evaluate_candidate_eligibility
from app.matching.experience import calculate_verified_experience
from app.matching.models import (
    CandidateMatchingContext,
    EligibilityStatus,
    JobMatchResult,
    MatchClassification,
    MatchingWeights,
    SkillGapReport,
)
from app.matching.semantic import EmbeddingProvider, TfIdfLexicalMatcher, cosine_similarity
from app.matching.skills import find_transferable_relations, normalize_skill_list

logger = logging.getLogger("mini.matching.engine")


class _AIMatchExplanationPayload(BaseModel):
    summary: str


class MatchingResultRepository(Protocol):
    """Port interface ready for future Neon PostgreSQL match persistence."""

    def save_result(self, result: JobMatchResult) -> None: ...

    def list_results(self, candidate_id: str) -> list[JobMatchResult]: ...


class InMemoryMatchingResultRepository:
    """Candidate-scoped in-memory store for deterministic matching results."""

    def __init__(self) -> None:
        self._store: dict[str, dict[str, JobMatchResult]] = {}

    def save_result(self, result: JobMatchResult) -> None:
        bucket = self._store.setdefault(result.candidate_id, {})
        bucket[result.job_id] = result

    def list_results(self, candidate_id: str) -> list[JobMatchResult]:
        return list(self._store.get(candidate_id, {}).values())


def classify_match_score(score: float) -> MatchClassification:
    if score >= 90.0:
        return MatchClassification.EXCELLENT
    if score >= 80.0:
        return MatchClassification.STRONG
    if score >= 70.0:
        return MatchClassification.GOOD
    if score >= 60.0:
        return MatchClassification.PARTIAL
    return MatchClassification.LOW


class SkillGapAnalyzer:
    """Builds transparent, frontend-chart-compatible skill-gap diagnostics."""

    def analyze(
        self,
        *,
        candidate: CandidateMatchingContext,
        job: ExtractedJobPosting,
        skill_score: float,
        experience_score: float,
        project_score: float,
        education_score: float,
        location_score: float,
    ) -> SkillGapReport:
        cand_skills = normalize_skill_list(candidate.verified_skills)
        cand_lower = {s.lower() for s in cand_skills}

        mandatory = normalize_skill_list(job.skills.mandatory_skills)
        preferred = normalize_skill_list(job.skills.preferred_skills)

        matched_mand = [s for s in mandatory if s.lower() in cand_lower]
        missing_mand = [s for s in mandatory if s.lower() not in cand_lower]
        matched_pref = [s for s in preferred if s.lower() in cand_lower]
        missing_pref = [s for s in preferred if s.lower() not in cand_lower]

        transferable = find_transferable_relations(
            missing_skills=[*missing_mand, *missing_pref],
            candidate_skills=cand_skills,
        )

        cand_certs_lower = {c.lower() for c in candidate.certifications}
        rel_certs = [
            c
            for c in job.skills.required_certifications
            if any(c.lower() in cc or cc in c.lower() for cc in cand_certs_lower)
        ]

        job_skill_terms = {s.lower() for s in (*mandatory, *preferred)}
        rel_projects = [
            p.title
            for p in candidate.projects
            if any(t.lower() in job_skill_terms for t in p.technologies)
            or any(s in p.description.lower() for s in job_skill_terms)
        ]
        rel_experience = [
            f"{e.designation} at {e.company_name}"
            for e in candidate.experience
            if any(s.lower() in job_skill_terms for s in e.skills_used)
        ]

        missing_evidence: list[str] = []
        if not candidate.projects:
            missing_evidence.append("No verified candidate projects supplied.")
        if not candidate.education:
            missing_evidence.append("No verified education history supplied.")
        if not mandatory and not preferred:
            missing_evidence.append("Job description did not disclose explicit technical skills.")

        recommendations: list[str] = []
        if missing_mand:
            recommendations.append(
                "Verify or document evidence for missing mandatory skills: "
                f"{', '.join(missing_mand)}."
            )
        if missing_pref:
            recommendations.append(
                f"Optional preferred skills to highlight if known: {', '.join(missing_pref)}."
            )

        radar_series: list[dict[str, float | str]] = [
            {"area": "Skills", "current": round(skill_score, 1), "target": 90.0},
            {"area": "Experience", "current": round(experience_score, 1), "target": 85.0},
            {"area": "Projects", "current": round(project_score, 1), "target": 85.0},
            {"area": "Education", "current": round(education_score, 1), "target": 90.0},
            {"area": "Location", "current": round(location_score, 1), "target": 90.0},
        ]

        mand_cov = round((len(matched_mand) / len(mandatory)) * 100.0, 1) if mandatory else 0.0
        pref_cov = round((len(matched_pref) / len(preferred)) * 100.0, 1) if preferred else 0.0
        chart_progress = {
            "mandatoryCoveragePct": mand_cov,
            "preferredCoveragePct": pref_cov,
        }

        return SkillGapReport(
            matched_mandatory_skills=matched_mand,
            missing_mandatory_skills=missing_mand,
            matched_preferred_skills=matched_pref,
            missing_preferred_skills=missing_pref,
            transferable_skills=transferable,
            relevant_certifications=rel_certs,
            relevant_projects=rel_projects,
            relevant_experience=rel_experience,
            missing_qualification_evidence=missing_evidence,
            recommended_improvement_areas=recommendations,
            chart_radar_series=radar_series,
            chart_skill_progress=chart_progress,
        )


class JobMatchingEngine:
    """Weighted candidate-job matching engine with renormalization and lexical fallback."""

    def __init__(
        self,
        *,
        weights: MatchingWeights | None = None,
        embedding_provider: EmbeddingProvider | None = None,
        lexical_matcher: TfIdfLexicalMatcher | None = None,
        skill_gap_analyzer: SkillGapAnalyzer | None = None,
        ai_router: CyclicAIRouter | None = None,
    ) -> None:
        self.default_weights = weights or MatchingWeights()
        self.embedding_provider = embedding_provider
        self.lexical_matcher = lexical_matcher or TfIdfLexicalMatcher()
        self.skill_gap_analyzer = skill_gap_analyzer or SkillGapAnalyzer()
        self.ai_router = ai_router

    async def score_job(
        self,
        *,
        candidate: CandidateMatchingContext,
        job: ExtractedJobPosting,
        weights: MatchingWeights | None = None,
        reference_date: date | None = None,
        explain_with_ai: bool = False,
    ) -> JobMatchResult:
        cfg = weights or self.default_weights
        cand_skills = normalize_skill_list(candidate.verified_skills)
        cand_lower = {s.lower() for s in cand_skills}

        mandatory = normalize_skill_list(job.skills.mandatory_skills)
        preferred = normalize_skill_list(job.skills.preferred_skills)
        all_job_skills_lower = {s.lower() for s in (*mandatory, *preferred)}

        inapplicable: list[str] = []
        missing_reqs: list[str] = []

        # 1. Technical Skills (0..100)
        if not mandatory and not preferred:
            tech_score = 0.0
            inapplicable.append("technical_skills")
        else:
            if not cand_lower:
                tech_score = 0.0
            elif mandatory and preferred:
                m_ratio = sum(1 for s in mandatory if s.lower() in cand_lower) / len(mandatory)
                p_ratio = sum(1 for s in preferred if s.lower() in cand_lower) / len(preferred)
                tech_score = (0.75 * m_ratio + 0.25 * p_ratio) * 100.0
            elif mandatory:
                m_ratio = sum(1 for s in mandatory if s.lower() in cand_lower) / len(mandatory)
                tech_score = m_ratio * 100.0
            else:
                p_ratio = sum(1 for s in preferred if s.lower() in cand_lower) / len(preferred)
                tech_score = p_ratio * 100.0

        # 2. Experience (0..100)
        exp_summary = calculate_verified_experience(
            candidate.experience,
            reference_date=reference_date,
            relevant_keywords=all_job_skills_lower,
        )
        is_internship_role = job.employment_type in (
            EmploymentType.INTERNSHIP,
            EmploymentType.INTERNSHIP_PPO,
        )
        effective_months = (
            exp_summary.total_unique_professional_months + exp_summary.internship_months
            if is_internship_role
            else exp_summary.total_unique_professional_months
        )
        if job.experience_level == ExperienceLevel.FRESHER or job.min_experience_years == 0.0:
            exp_score = 100.0
        elif job.min_experience_years is not None and job.min_experience_years > 0:
            req_months = job.min_experience_years * 12.0
            exp_score = min(100.0, (effective_months / req_months) * 100.0)
        else:
            exp_score = 0.0
            inapplicable.append("experience")

        # 3. Project Relevance (0..100)
        if not candidate.projects:
            proj_score = 0.0
            if not all_job_skills_lower:
                inapplicable.append("project_relevance")
        else:
            if not all_job_skills_lower:
                proj_score = 0.0
                inapplicable.append("project_relevance")
            else:
                proj_tokens: set[str] = set()
                for p in candidate.projects:
                    for t in normalize_skill_list(p.technologies):
                        proj_tokens.add(t.lower())
                    for t in p.description.lower().split():
                        proj_tokens.add(t.strip(",.;:"))
                overlap = len(all_job_skills_lower & proj_tokens)
                proj_score = min(
                    100.0, (overlap / max(1, min(len(all_job_skills_lower), 4))) * 100.0
                )

        # 4. Education (0..100)
        edu_reqs = job.education
        has_edu_reqs = bool(
            edu_reqs.required_degrees
            or edu_reqs.eligible_branches
            or edu_reqs.graduation_batches
            or edu_reqs.minimum_cgpa is not None
            or edu_reqs.minimum_percentage is not None
        )
        if not has_edu_reqs and not candidate.education:
            edu_score = 0.0
            inapplicable.append("education")
        elif not candidate.education:
            edu_score = 0.0
        elif not has_edu_reqs:
            edu_score = 100.0
        else:
            elig_tmp = evaluate_candidate_eligibility(candidate, job)
            # Score proportion of academic checks passed
            if not elig_tmp.unmet_requirements and not elig_tmp.missing_candidate_information:
                edu_score = 100.0
            elif elig_tmp.passed_checks:
                total_acad = (
                    len(elig_tmp.passed_checks)
                    + len(elig_tmp.unmet_requirements)
                    + len(elig_tmp.missing_candidate_information)
                )
                edu_score = (len(elig_tmp.passed_checks) / max(1, total_acad)) * 100.0
            else:
                edu_score = 0.0

        # 5. Semantic Similarity (0..100) — embedding adapter or offline TF-IDF fallback
        cand_text = " ".join(
            [
                candidate.headline,
                candidate.summary,
                " ".join(cand_skills),
                " ".join(f"{p.title} {p.description}" for p in candidate.projects),
            ]
        ).strip()
        job_text = f"{job.job_title or ''} {job.job_description}".strip()
        semantic_source = "lexical_tfidf_fallback"
        if not cand_text or not job_text:
            sem_score = 0.0
            semantic_source = "unavailable_empty_text"
        elif self.embedding_provider is not None and self.embedding_provider.is_available():
            vecs = await self.embedding_provider.embed_texts([cand_text, job_text])
            sim = cosine_similarity(vecs[0], vecs[1])
            sem_score = round(sim * 100.0, 2)
            semantic_source = "chromadb_vector_embeddings"
        else:
            raw_sim = self.lexical_matcher.similarity(cand_text, job_text)
            # Scale TF-IDF similarity cleanly within [0, 100]
            sem_score = round(min(100.0, raw_sim * 140.0), 2)

        # 6. Location Preferences (0..100)
        if (
            not candidate.preferred_cities
            and not candidate.preferred_countries
            and not candidate.preferred_arrangements
        ):
            loc_score = 50.0  # Uncertain evidence -> neutral 50%, never free 100%
        elif job.location.work_arrangement == WorkArrangement.REMOTE:
            if not candidate.preferred_arrangements or "Remote" in candidate.preferred_arrangements:
                loc_score = 100.0
            else:
                loc_score = 65.0
        else:
            city_match = bool(
                job.location.city
                and any(job.location.city.lower() == c.lower() for c in candidate.preferred_cities)
            )
            country_match = bool(
                job.location.country
                and any(
                    job.location.country.lower() == c.lower() for c in candidate.preferred_countries
                )
            )
            if city_match:
                loc_score = 100.0
            elif country_match and candidate.open_to_relocation:
                loc_score = 80.0
            elif candidate.open_to_relocation:
                loc_score = 60.0
            else:
                loc_score = 20.0

        # 7. Certifications (0..100)
        if not job.skills.required_certifications:
            cert_score = 0.0
            inapplicable.append("certifications")
        elif not candidate.certifications:
            cert_score = 0.0
        else:
            cand_certs = {c.lower() for c in candidate.certifications}
            matched_c = sum(
                1
                for rc in job.skills.required_certifications
                if any(rc.lower() in cc or cc in rc.lower() for cc in cand_certs)
            )
            cert_score = (matched_c / len(job.skills.required_certifications)) * 100.0

        # Clamp all component scores cleanly to [0, 100]
        raw_scores = {
            "technical_skills": max(0.0, min(100.0, round(tech_score, 2))),
            "experience": max(0.0, min(100.0, round(exp_score, 2))),
            "project_relevance": max(0.0, min(100.0, round(proj_score, 2))),
            "education": max(0.0, min(100.0, round(edu_score, 2))),
            "semantic_similarity": max(0.0, min(100.0, round(sem_score, 2))),
            "location_preferences": max(0.0, min(100.0, round(loc_score, 2))),
            "certifications": max(0.0, min(100.0, round(cert_score, 2))),
        }

        weight_map = {
            "technical_skills": cfg.technical_skills,
            "experience": cfg.experience,
            "project_relevance": cfg.project_relevance,
            "education": cfg.education,
            "semantic_similarity": cfg.semantic_similarity,
            "location_preferences": cfg.location_preferences,
            "certifications": cfg.certifications,
        }

        active_weights = {k: w for k, w in weight_map.items() if k not in inapplicable and w > 0.0}
        weight_sum = sum(active_weights.values())
        if weight_sum <= 0.0:
            applied_weights = {k: 0.0 for k in weight_map}
            overall = 0.0
        else:
            applied_weights = {
                k: round((w / weight_sum) * 100.0, 2) if k in active_weights else 0.0
                for k, w in weight_map.items()
            }
            overall = round(
                max(
                    0.0,
                    min(
                        100.0,
                        sum((raw_scores[k] * applied_weights[k]) / 100.0 for k in active_weights),
                    ),
                ),
                2,
            )

        eligibility = evaluate_candidate_eligibility(candidate, job)
        skill_gap = self.skill_gap_analyzer.analyze(
            candidate=candidate,
            job=job,
            skill_score=raw_scores["technical_skills"],
            experience_score=raw_scores["experience"],
            project_score=raw_scores["project_relevance"],
            education_score=raw_scores["education"],
            location_score=raw_scores["location_preferences"],
        )

        # Evidence coverage & matching confidence
        evidence_checks = [
            bool(cand_skills),
            bool(candidate.education),
            bool(candidate.projects),
            bool(candidate.experience) or candidate.is_fresher,
            bool(candidate.preferred_cities or candidate.preferred_arrangements),
        ]
        evidence_coverage = round(sum(1 for c in evidence_checks if c) / len(evidence_checks), 2)
        matching_confidence = round(
            min(1.0, evidence_coverage * job.extraction_confidence + 0.15), 2
        )
        if not cand_skills and not candidate.education and not candidate.projects:
            matching_confidence = 0.15

        missing_reqs = [f"Missing skill: {s}" for s in skill_gap.missing_mandatory_skills]
        missing_reqs.extend(eligibility.unmet_requirements)

        reasons: list[str] = []
        if skill_gap.matched_mandatory_skills:
            reasons.append(
                f"Matched mandatory skills: {', '.join(skill_gap.matched_mandatory_skills)}."
            )
        if skill_gap.relevant_projects:
            reasons.append(f"Relevant projects: {', '.join(skill_gap.relevant_projects)}.")
        if skill_gap.relevant_experience:
            reasons.append(f"Relevant experience: {', '.join(skill_gap.relevant_experience)}.")
        if eligibility.status == EligibilityStatus.INELIGIBLE:
            reasons.append(
                f"Mandatory eligibility unmet: {'; '.join(eligibility.unmet_requirements)}"
            )

        ai_explanation: str | None = None
        ai_provider: str | None = None
        if explain_with_ai and self.ai_router is not None:
            ai_explanation, ai_provider = await self._explain_match_with_ai(
                overall=overall,
                eligibility=eligibility.status,
                skill_gap=skill_gap,
                job_title=job.job_title or "Role",
            )

        return JobMatchResult(
            candidate_id=candidate.candidate_id,
            job_id=job.job_id,
            overall_match_score=overall,
            match_classification=classify_match_score(overall),
            technical_skill_score=raw_scores["technical_skills"],
            experience_score=raw_scores["experience"],
            project_relevance_score=raw_scores["project_relevance"],
            education_score=raw_scores["education"],
            semantic_score=raw_scores["semantic_similarity"],
            location_score=raw_scores["location_preferences"],
            certification_score=raw_scores["certifications"],
            semantic_source=semantic_source,
            evidence_coverage=evidence_coverage,
            matching_confidence=matching_confidence,
            eligibility=eligibility,
            experience_summary=exp_summary,
            inapplicable_factors=inapplicable,
            applied_scoring_weights=applied_weights,
            missing_requirements=missing_reqs,
            unresolved_requirements=eligibility.missing_candidate_information,
            skill_gap=skill_gap,
            recommendation_reasons=reasons,
            ai_explanation=ai_explanation,
            ai_explanation_provider=ai_provider,
            independent_from_external_ats=True,
            requires_candidate_approval_for_resume=True,
        )

    async def _explain_match_with_ai(
        self,
        *,
        overall: float,
        eligibility: EligibilityStatus,
        skill_gap: SkillGapReport,
        job_title: str,
    ) -> tuple[str | None, str | None]:
        safe_title = sanitize_untrusted_input(job_title, source_label="job_title")
        req = AIRequest(
            request_id=f"match-exp-{abs(hash(job_title)) % 100000}",
            task_type=AITaskType.JOB_MATCH_EXPLANATION,
            privacy_classification=PrivacyClassification.CANDIDATE_INTERNAL,
            candidate_consent_granted=True,
            require_json=True,
            messages=[
                AIMessage(
                    role="user",
                    content=(
                        f"Explain deterministic match {overall}% ({eligibility.value}) "
                        f"for {safe_title}. "
                        f"Matched: {skill_gap.matched_mandatory_skills}; Missing: "
                        f'{skill_gap.missing_mandatory_skills}. Return JSON {{"summary": "..."}}.'
                    ),
                )
            ],
        )
        try:
            res = await self.ai_router.execute(req, response_model=_AIMatchExplanationPayload)
            parsed = _AIMatchExplanationPayload.model_validate(res.structured_data or {})
            return parsed.summary, res.provider_used
        except (MiniAppError, Exception) as exc:
            logger.info("AI match explanation skipped (%s)", type(exc).__name__)
            return None, None


class JobRecommendationService:
    """Ranks candidate opportunities prioritizing eligibility, skills, evidence, and freshness."""

    def __init__(
        self,
        *,
        matching_engine: JobMatchingEngine | None = None,
        result_repository: InMemoryMatchingResultRepository | None = None,
    ) -> None:
        self.matching_engine = matching_engine or JobMatchingEngine()
        self.result_repository = result_repository or InMemoryMatchingResultRepository()

    async def rank_jobs(
        self,
        *,
        candidate: CandidateMatchingContext,
        jobs: list[NormalizedJobRecord],
        weights: MatchingWeights | None = None,
        reference_date: date | None = None,
        exclude_expired: bool = True,
    ) -> list[tuple[NormalizedJobRecord, JobMatchResult]]:
        eligible_pool = [
            j for j in jobs if not (exclude_expired and j.is_expired) and not j.is_duplicate
        ]
        scored: list[tuple[NormalizedJobRecord, JobMatchResult]] = []

        for job_rec in eligible_pool:
            match = await self.matching_engine.score_job(
                candidate=candidate,
                job=job_rec.extracted,
                weights=weights,
                reference_date=reference_date,
            )
            self.result_repository.save_result(match)
            scored.append((job_rec, match))

        eligibility_rank = {
            EligibilityStatus.ELIGIBLE: 3,
            EligibilityStatus.INSUFFICIENT_INFORMATION: 2,
            EligibilityStatus.REQUIRES_REVIEW: 1,
            EligibilityStatus.INELIGIBLE: 0,
        }
        scored.sort(
            key=lambda pair: (
                eligibility_rank[pair[1].eligibility.status],
                pair[1].overall_match_score,
                pair[1].evidence_coverage,
                pair[0].extracted.posted_date or date.min,
            ),
            reverse=True,
        )
        return scored
