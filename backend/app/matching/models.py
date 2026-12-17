from __future__ import annotations

from datetime import date
from enum import StrEnum

from pydantic import BaseModel, Field


class EligibilityStatus(StrEnum):
    ELIGIBLE = "ELIGIBLE"
    INELIGIBLE = "INELIGIBLE"
    REQUIRES_REVIEW = "REQUIRES_REVIEW"
    INSUFFICIENT_INFORMATION = "INSUFFICIENT_INFORMATION"


class MatchClassification(StrEnum):
    EXCELLENT = "Excellent Match"
    STRONG = "Strong Match"
    GOOD = "Good Match"
    PARTIAL = "Partial Match"
    LOW = "Low Match"


class CandidateEmploymentEntry(BaseModel):
    """Verified candidate work or internship entry with exact dates."""

    company_name: str
    designation: str
    employment_type: str = "Full-time"  # Full-time, Part-time, Contract, Internship, Freelance
    start_date: date
    end_date: date | None = None
    is_current: bool = False
    domain_tags: list[str] = Field(default_factory=list)
    skills_used: list[str] = Field(default_factory=list)


class CandidateEducationEntry(BaseModel):
    institution: str
    degree: str
    branch: str | None = None
    graduation_year: int | None = None
    cgpa: float | None = None
    cgpa_scale: float | None = None
    percentage: float | None = None
    has_active_backlogs: bool | None = None


class CandidateProjectEntry(BaseModel):
    title: str
    description: str = ""
    technologies: list[str] = Field(default_factory=list)
    outcomes: list[str] = Field(default_factory=list)


class CandidateMatchingContext(BaseModel):
    """Verified candidate profile context (replaces direct DB until Neon integration)."""

    candidate_id: str
    is_fresher: bool = False
    headline: str = ""
    summary: str = ""
    verified_skills: list[str] = Field(default_factory=list)
    education: list[CandidateEducationEntry] = Field(default_factory=list)
    experience: list[CandidateEmploymentEntry] = Field(default_factory=list)
    projects: list[CandidateProjectEntry] = Field(default_factory=list)
    certifications: list[str] = Field(default_factory=list)
    preferred_countries: list[str] = Field(default_factory=list)
    preferred_cities: list[str] = Field(default_factory=list)
    preferred_arrangements: list[str] = Field(default_factory=list)
    work_authorization_countries: list[str] = Field(default_factory=list)
    requires_sponsorship: bool | None = None
    open_to_relocation: bool = True


class ExperienceCalculationSummary(BaseModel):
    total_unique_professional_months: int = 0
    total_unique_professional_years: float = 0.0
    internship_months: int = 0
    freelance_months: int = 0
    relevant_professional_months: int = 0
    has_overlapping_intervals: bool = False


class EligibilityEvaluationResult(BaseModel):
    status: EligibilityStatus
    passed_checks: list[str] = Field(default_factory=list)
    unmet_requirements: list[str] = Field(default_factory=list)
    review_required_items: list[str] = Field(default_factory=list)
    missing_candidate_information: list[str] = Field(default_factory=list)


class MatchingWeights(BaseModel):
    technical_skills: float = Field(default=35.0, ge=0.0)
    experience: float = Field(default=20.0, ge=0.0)
    project_relevance: float = Field(default=15.0, ge=0.0)
    education: float = Field(default=10.0, ge=0.0)
    semantic_similarity: float = Field(default=10.0, ge=0.0)
    location_preferences: float = Field(default=5.0, ge=0.0)
    certifications: float = Field(default=5.0, ge=0.0)


class SkillGapReport(BaseModel):
    matched_mandatory_skills: list[str] = Field(default_factory=list)
    missing_mandatory_skills: list[str] = Field(default_factory=list)
    matched_preferred_skills: list[str] = Field(default_factory=list)
    missing_preferred_skills: list[str] = Field(default_factory=list)
    transferable_skills: list[dict[str, str]] = Field(default_factory=list)
    relevant_certifications: list[str] = Field(default_factory=list)
    relevant_projects: list[str] = Field(default_factory=list)
    relevant_experience: list[str] = Field(default_factory=list)
    missing_qualification_evidence: list[str] = Field(default_factory=list)
    recommended_improvement_areas: list[str] = Field(default_factory=list)
    chart_radar_series: list[dict[str, float | str]] = Field(default_factory=list)
    chart_skill_progress: dict[str, float] = Field(default_factory=dict)


class JobMatchResult(BaseModel):
    candidate_id: str
    job_id: str
    overall_match_score: float = Field(ge=0.0, le=100.0)
    match_classification: MatchClassification
    technical_skill_score: float = Field(ge=0.0, le=100.0)
    experience_score: float = Field(ge=0.0, le=100.0)
    project_relevance_score: float = Field(ge=0.0, le=100.0)
    education_score: float = Field(ge=0.0, le=100.0)
    semantic_score: float = Field(ge=0.0, le=100.0)
    location_score: float = Field(ge=0.0, le=100.0)
    certification_score: float = Field(ge=0.0, le=100.0)
    semantic_source: str = "lexical_tfidf_fallback"
    evidence_coverage: float = Field(ge=0.0, le=1.0)
    matching_confidence: float = Field(ge=0.0, le=1.0)
    eligibility: EligibilityEvaluationResult
    experience_summary: ExperienceCalculationSummary
    inapplicable_factors: list[str] = Field(default_factory=list)
    applied_scoring_weights: dict[str, float] = Field(default_factory=dict)
    missing_requirements: list[str] = Field(default_factory=list)
    unresolved_requirements: list[str] = Field(default_factory=list)
    skill_gap: SkillGapReport
    recommendation_reasons: list[str] = Field(default_factory=list)
    ai_explanation: str | None = None
    ai_explanation_provider: str | None = None
    independent_from_external_ats: bool = True
    requires_candidate_approval_for_resume: bool = True
