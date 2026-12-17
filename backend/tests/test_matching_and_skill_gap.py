from __future__ import annotations

from datetime import date

import httpx
import pytest
from app.ai.resilience import RetryManager
from app.ai.router import CyclicAIRouter
from app.core.config import Settings
from app.jobs import (
    CandidateApprovalPolicy,
    EmploymentType,
    ExperienceLevel,
    InMemoryCandidateJobRepository,
    JobCompensationInfo,
    JobDescriptionExtractor,
    JobEducationRequirements,
    JobLocationInfo,
    JobNormalizer,
    JobSkillsRequirements,
    JobSourcePlatform,
    JobWorkflowStatus,
    ManualJobInputAdapter,
    WorkArrangement,
)
from app.jobs.models import ExtractedJobPosting
from app.matching import (
    CandidateEducationEntry,
    CandidateEmploymentEntry,
    CandidateMatchingContext,
    CandidateProjectEntry,
    DeferredChromaEmbeddingAdapter,
    EligibilityStatus,
    EmbeddingModelDescriptor,
    JobMatchingEngine,
    JobRecommendationService,
    MatchClassification,
    MatchingWeights,
    calculate_verified_experience,
    classify_match_score,
    cosine_similarity,
    evaluate_candidate_eligibility,
    validate_embedding_compatibility,
)


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


def _sample_candidate(
    *, cgpa: float = 8.9, batch: int = 2025, backlogs: bool = False
) -> CandidateMatchingContext:
    return CandidateMatchingContext(
        candidate_id="cand-aarav",
        is_fresher=False,
        headline="Senior Backend & Python Engineer",
        summary=(
            "Built FastAPI microservices, PostgreSQL vector indexing, and Docker AWS deployments."
        ),
        verified_skills=["Python", "FastAPI", "PostgreSQL", "Docker", "AWS", "TypeScript", "SQL"],
        education=[
            CandidateEducationEntry(
                institution="NIT Karnataka",
                degree="B.Tech",
                branch="Computer Science",
                graduation_year=batch,
                cgpa=cgpa,
                cgpa_scale=10.0,
                has_active_backlogs=backlogs,
            )
        ],
        experience=[
            CandidateEmploymentEntry(
                company_name="CloudScale Systems",
                designation="Backend Engineer",
                employment_type="Full-time",
                start_date=date(2024, 1, 1),
                end_date=date(2026, 1, 1),
                skills_used=["Python", "FastAPI", "PostgreSQL"],
            )
        ],
        projects=[
            CandidateProjectEntry(
                title="Career Memory Engine",
                description="FastAPI + PostgreSQL + Docker RAG pipeline",
                technologies=["Python", "FastAPI", "PostgreSQL", "Docker"],
            )
        ],
        certifications=["AWS Certified Solutions Architect"],
        preferred_countries=["India"],
        preferred_cities=["Bengaluru"],
        preferred_arrangements=["Remote", "Hybrid"],
        work_authorization_countries=["India"],
    )


def _sample_python_job(
    *,
    min_exp: float = 2.0,
    min_cgpa: float = 7.0,
    batches: list[int] | None = None,
    certs: list[str] | None = None,
) -> ExtractedJobPosting:
    return ExtractedJobPosting(
        job_id="job-py-1",
        job_title="Python Backend Developer",
        company_name="Aurora Cloud AI",
        job_description=(
            "We need a Python Backend Developer proficient in FastAPI, PostgreSQL, Docker, AWS. "
            "Must build distributed services and vector retrieval."
        ),
        original_source=JobSourcePlatform.MANUAL,
        location=JobLocationInfo(
            country="India", city="Bengaluru", work_arrangement=WorkArrangement.HYBRID
        ),
        employment_type=EmploymentType.FULL_TIME,
        experience_level=ExperienceLevel.EXPERIENCED,
        min_experience_years=min_exp,
        education=JobEducationRequirements(
            required_degrees=["B.Tech"],
            eligible_branches=["Computer Science", "IT"],
            graduation_batches=batches if batches is not None else [2025, 2026],
            minimum_cgpa=min_cgpa,
            backlog_allowed=False,
        ),
        skills=JobSkillsRequirements(
            mandatory_skills=["Python", "FastAPI", "PostgreSQL", "Docker"],
            preferred_skills=["AWS", "Kubernetes"],
            required_certifications=certs or [],
        ),
        compensation=JobCompensationInfo(
            lpa_min=10.0, lpa_max=15.0, currency="INR", is_disclosed=True
        ),
        source_reference="manual:aurora",
        extraction_confidence=0.95,
    )


def test_15_to_18_experience_overlap_internships_and_eligibility() -> None:
    # 17 & 18. Overlapping full-time roles MUST NOT double-count months; internships separated
    summary = calculate_verified_experience(
        [
            CandidateEmploymentEntry(
                company_name="Co A",
                designation="Backend",
                employment_type="Full-time",
                start_date=date(2024, 1, 1),
                end_date=date(2025, 1, 1),  # 13 inclusive month ticks (12-13)
            ),
            CandidateEmploymentEntry(
                company_name="Co B",
                designation="Consultant",
                employment_type="Full-time",
                start_date=date(2024, 7, 1),
                end_date=date(
                    2025, 7, 1
                ),  # overlaps 6 months with Co A -> unique span = Jan 2024..Jul 2025 (19m, NOT 26m)
            ),
            CandidateEmploymentEntry(
                company_name="Co C",
                designation="Summer Intern",
                employment_type="Internship",
                start_date=date(2023, 5, 1),
                end_date=date(2023, 8, 1),
            ),
        ]
    )
    assert summary.has_overlapping_intervals is True
    assert summary.total_unique_professional_months == 19  # Not ~26 double-counted!
    assert summary.internship_months == 4

    # 15 & 16. CGPA, batch, backlog checks
    job = _sample_python_job(min_cgpa=7.5, batches=[2025, 2026])
    elig_ok = evaluate_candidate_eligibility(_sample_candidate(cgpa=8.9, batch=2025), job)
    assert elig_ok.status == EligibilityStatus.ELIGIBLE

    elig_low_cgpa = evaluate_candidate_eligibility(_sample_candidate(cgpa=6.8, batch=2025), job)
    assert elig_low_cgpa.status == EligibilityStatus.INELIGIBLE

    elig_wrong_batch = evaluate_candidate_eligibility(_sample_candidate(cgpa=8.9, batch=2022), job)
    assert elig_wrong_batch.status == EligibilityStatus.INELIGIBLE

    elig_backlog = evaluate_candidate_eligibility(
        _sample_candidate(cgpa=8.9, batch=2025, backlogs=True), job
    )
    assert elig_backlog.status == EligibilityStatus.INELIGIBLE


@pytest.mark.anyio
async def test_19_and_22_to_28_matching_scoring_weights_and_skill_gap() -> None:
    engine = JobMatchingEngine()
    cand = _sample_candidate()
    job = _sample_python_job()

    # 22. Strong / Excellent Match with explicit component breakdown
    strong = await engine.score_job(candidate=cand, job=job)
    assert 80.0 <= strong.overall_match_score <= 100.0
    assert strong.match_classification in (
        MatchClassification.STRONG,
        MatchClassification.EXCELLENT,
    )
    assert strong.technical_skill_score >= 85.0
    assert strong.experience_score == 100.0
    assert strong.education_score == 100.0
    assert strong.semantic_source == "lexical_tfidf_fallback"
    assert "certifications" in strong.inapplicable_factors
    assert round(sum(strong.applied_scoring_weights.values()), 1) == 100.0
    assert strong.independent_from_external_ats is True
    assert strong.requires_candidate_approval_for_resume is True

    # 23 & 25. Partial Match + Skill Gap + Transferable Relation (MySQL != PostgreSQL)
    partial_cand = CandidateMatchingContext(
        candidate_id="cand-partial",
        verified_skills=["Python", "MySQL"],
        education=[
            CandidateEducationEntry(
                institution="NIT",
                degree="B.Tech",
                branch="CSE",
                graduation_year=2025,
                cgpa=8.0,
                has_active_backlogs=False,
            )
        ],
        experience=[],
    )
    partial = await engine.score_job(candidate=partial_cand, job=job)
    assert partial.overall_match_score < strong.overall_match_score
    assert "PostgreSQL" in partial.skill_gap.missing_mandatory_skills
    assert any(
        rel["required_skill"] == "PostgreSQL" and rel["candidate_related_skill"] == "MySQL"
        for rel in partial.skill_gap.transferable_skills
    )
    assert len(partial.skill_gap.chart_radar_series) == 5

    # 19. Missing info on Fresher role -> INSUFFICIENT_INFORMATION & low evidence coverage
    fresher_job = _sample_python_job(min_exp=0.0)
    sparse_cand = CandidateMatchingContext(candidate_id="cand-sparse", is_fresher=True)
    sparse = await engine.score_job(candidate=sparse_cand, job=fresher_job)
    assert sparse.eligibility.status == EligibilityStatus.INSUFFICIENT_INFORMATION
    assert sparse.evidence_coverage < 0.5
    assert sparse.overall_match_score < 40.0

    # 24. High-scoring skill candidate failing mandatory eligibility still marked INELIGIBLE
    inelig_high = await engine.score_job(
        candidate=_sample_candidate(cgpa=6.2, batch=2025),
        job=_sample_python_job(min_cgpa=7.5),
    )
    assert inelig_high.overall_match_score >= 70.0
    assert inelig_high.eligibility.status == EligibilityStatus.INELIGIBLE

    # 26. Classification boundaries
    assert classify_match_score(95.0) == MatchClassification.EXCELLENT
    assert classify_match_score(84.0) == MatchClassification.STRONG
    assert classify_match_score(72.0) == MatchClassification.GOOD
    assert classify_match_score(65.0) == MatchClassification.PARTIAL
    assert classify_match_score(45.0) == MatchClassification.LOW

    # 27. Custom scoring weights re-balance overall score cleanly
    exp_heavy = MatchingWeights(
        technical_skills=10,
        experience=70,
        project_relevance=5,
        education=5,
        semantic_similarity=5,
        location_preferences=5,
        certifications=0,
    )
    reweighted = await engine.score_job(candidate=partial_cand, job=job, weights=exp_heavy)
    assert reweighted.applied_scoring_weights["experience"] > 65.0


@pytest.mark.anyio
async def test_29_to_33_semantic_ai_fallback_approval_gate_and_tenant_isolation() -> None:
    # 29. Semantic adapter interface & dimension validation
    stub = DeferredChromaEmbeddingAdapter()
    assert stub.is_available() is False
    with pytest.raises(ValueError):
        cosine_similarity([1.0, 0.0], [1.0, 0.0, 0.0])
    with pytest.raises(ValueError):
        validate_embedding_compatibility(
            EmbeddingModelDescriptor("bge-small", "1.0", 384),
            EmbeddingModelDescriptor("bge-large", "1.0", 1024),
        )

    class MockEmbedder:
        descriptor = EmbeddingModelDescriptor("mock-embed", "1", 3)

        def is_available(self) -> bool:
            return True

        async def embed_texts(self, texts: list[str]) -> list[list[float]]:
            return [[1.0, 0.0, 0.0] for _ in texts]

    engine_vec = JobMatchingEngine(embedding_provider=MockEmbedder())
    vec_res = await engine_vec.score_job(candidate=_sample_candidate(), job=_sample_python_job())
    assert vec_res.semantic_source == "chromadb_vector_embeddings"
    assert vec_res.semantic_score == 100.0

    # 30. AI unavailable preserves deterministic score; mocked AI adds explanation only
    unconf_router = CyclicAIRouter(settings=Settings(_env_file=None))
    engine_no_ai = JobMatchingEngine(ai_router=unconf_router)
    no_ai_res = await engine_no_ai.score_job(
        candidate=_sample_candidate(), job=_sample_python_job(), explain_with_ai=True
    )
    assert no_ai_res.ai_explanation is None
    assert no_ai_res.overall_match_score > 80.0
    await unconf_router.aclose()

    async def ai_explain_handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            200,
            json={
                "model": "mock-m",
                "choices": [
                    {
                        "message": {
                            "role": "assistant",
                            "content": '{"summary":"Strong verified Python and FastAPI overlap."}',
                        }
                    }
                ],
                "usage": {"prompt_tokens": 10, "completion_tokens": 10, "total_tokens": 20},
            },
        )

    client = httpx.AsyncClient(transport=httpx.MockTransport(ai_explain_handler))
    ok_router = CyclicAIRouter(
        settings=Settings(_env_file=None, openrouter_api_key="or-1", openrouter_model="mock-m"),
        http_client=client,
        retry_manager=RetryManager(max_retries_per_provider=0),
    )
    engine_ai = JobMatchingEngine(ai_router=ok_router)
    with_ai_res = await engine_ai.score_job(
        candidate=_sample_candidate(), job=_sample_python_job(), explain_with_ai=True
    )
    assert with_ai_res.overall_match_score == no_ai_res.overall_match_score  # AI cannot alter score
    assert "Python" in (with_ai_res.ai_explanation or "")
    await client.aclose()

    # 31 & 33. Candidate Approval Policy + Recommendations + Tenant Isolation
    repo = InMemoryCandidateJobRepository()
    manual = ManualJobInputAdapter()
    normalizer = JobNormalizer()
    extractor = JobDescriptionExtractor()

    raw_live = manual.ingest_pasted_description(
        description="Company: Aurora AI\nRole: Python Developer\nRequired: Python, FastAPI\n12 LPA"
    )
    raw_exp = manual.ingest_pasted_description(
        description="Company: OldCorp\nRole: Backend Dev\nRequired: Python\nDeadline: 2020-01-01"
    )
    norm_live = normalizer.normalize((await extractor.extract_jobs(raw_live))[0])
    norm_exp = normalizer.normalize(
        (await extractor.extract_jobs(raw_exp))[0], reference_date=date(2026, 12, 17)
    )
    repo.save_job("cand-aarav", norm_live)
    repo.save_job("cand-aarav", norm_exp)

    # Tenant isolation: second candidate sees zero jobs from cand-aarav
    assert repo.list_jobs("cand-other") == []

    # Saving NEVER unlocks resume generation; Expired cannot be approved; Approved unlocks cleanly
    saved_dec = CandidateApprovalPolicy.apply_decision(
        candidate_id="cand-aarav", job=norm_live, action=JobWorkflowStatus.SAVED, repository=repo
    )
    assert saved_dec.resume_generation_permitted is False

    with pytest.raises(Exception) as exp_err:
        CandidateApprovalPolicy.apply_decision(
            candidate_id="cand-aarav", job=norm_exp, action=JobWorkflowStatus.APPROVED
        )
    assert getattr(exp_err.value, "code", None) == "expired_job_approval_blocked"

    approved_dec = CandidateApprovalPolicy.apply_decision(
        candidate_id="cand-aarav", job=norm_live, action=JobWorkflowStatus.APPROVED, repository=repo
    )
    assert approved_dec.resume_generation_permitted is True
    assert approved_dec.application_submitted_externally is False

    rec_svc = JobRecommendationService(matching_engine=engine_no_ai)
    ranked = await rec_svc.rank_jobs(candidate=_sample_candidate(), jobs=[norm_live, norm_exp])
    assert len(ranked) == 1  # Expired job excluded from active recommendations
    assert ranked[0][0].job_id == norm_live.job_id
