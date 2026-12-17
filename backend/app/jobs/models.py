from __future__ import annotations

from datetime import date, datetime
from enum import StrEnum

from pydantic import BaseModel, Field


class JobSourcePlatform(StrEnum):
    """Canonical supported job discovery & candidate-provided ingestion channels."""

    TELEGRAM = "Telegram"
    LINKEDIN = "LinkedIn"
    WHATSAPP = "WhatsApp"
    GREENHOUSE = "Greenhouse"
    LEVER = "Lever"
    ASHBY = "Ashby"
    ADZUNA = "Adzuna"
    CAREER_PAGE_JSONLD = "Career Page JSON-LD"
    MANUAL = "Manual Entry"
    APPLY_AGENT = "MINI Apply Agent"
    EXTERNAL_API = "External API"


class JobWorkflowStatus(StrEnum):
    """End-to-end job lifecycle states respecting explicit candidate approval gates."""

    JOB_DISCOVERED = "JOB_DISCOVERED"
    JOB_EXTRACTED = "JOB_EXTRACTED"
    JOB_NORMALIZED = "JOB_NORMALIZED"
    MATCH_CALCULATED = "MATCH_CALCULATED"
    RECOMMENDED = "RECOMMENDED"
    AWAITING_CANDIDATE_APPROVAL = "AWAITING_CANDIDATE_APPROVAL"
    APPROVED = "APPROVED"
    DECLINED = "DECLINED"
    SAVED = "SAVED"
    EXPIRED = "EXPIRED"


class EmploymentType(StrEnum):
    FULL_TIME = "Full-time"
    PART_TIME = "Part-time"
    INTERNSHIP = "Internship"
    INTERNSHIP_PPO = "Internship + PPO"
    CONTRACT = "Contract"
    TEMPORARY = "Temporary"
    PERMANENT = "Permanent"
    UNKNOWN = "Unknown"


class WorkArrangement(StrEnum):
    REMOTE = "Remote"
    HYBRID = "Hybrid"
    ONSITE = "On-site"
    UNKNOWN = "Unknown"


class ExperienceLevel(StrEnum):
    FRESHER = "Fresher"
    EXPERIENCED = "Experienced"
    UNKNOWN = "Unknown"


class JobRiskCategory(StrEnum):
    MISSING_COMPANY = "MISSING_COMPANY"
    MISSING_APPLICATION_URL = "MISSING_APPLICATION_URL"
    SUSPICIOUS_PAYMENT_REQUEST = "SUSPICIOUS_PAYMENT_REQUEST"
    UNVERIFIED_LINK = "UNVERIFIED_LINK"
    EXPIRED_DEADLINE = "EXPIRED_DEADLINE"
    INCONSISTENT_SALARY = "INCONSISTENT_SALARY"
    INCOMPLETE_DESCRIPTION = "INCOMPLETE_DESCRIPTION"
    UNNECESSARY_PERSONAL_DATA_REQUEST = "UNNECESSARY_PERSONAL_DATA_REQUEST"
    SUSPICIOUS_ANNOUNCEMENT = "SUSPICIOUS_ANNOUNCEMENT"


class RawJobItem(BaseModel):
    """Raw job announcement captured from a source adapter prior to JD extraction."""

    source_platform: JobSourcePlatform
    source_reference: str
    external_job_id: str | None = None
    company_hint: str | None = None
    title_hint: str | None = None
    location_hint: str | None = None
    application_url_hint: str | None = None
    posted_at: datetime | None = None
    deadline_hint: date | None = None
    raw_text: str
    ingestion_mode: str = "candidate_provided"
    channel_id: str | None = None
    telegram_update_id: int | None = None
    message_id: str | None = None


class JobLocationInfo(BaseModel):
    country: str | None = None
    state: str | None = None
    city: str | None = None
    work_arrangement: WorkArrangement = WorkArrangement.UNKNOWN
    relocation_required: bool | None = None
    raw_location: str | None = None


class JobEducationRequirements(BaseModel):
    required_degrees: list[str] = Field(default_factory=list)
    preferred_degrees: list[str] = Field(default_factory=list)
    eligible_branches: list[str] = Field(default_factory=list)
    graduation_batches: list[int] = Field(default_factory=list)
    minimum_cgpa: float | None = None
    minimum_percentage: float | None = None
    backlog_allowed: bool | None = None
    service_agreement_info: str | None = None


class JobSkillsRequirements(BaseModel):
    mandatory_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    programming_languages: list[str] = Field(default_factory=list)
    frameworks: list[str] = Field(default_factory=list)
    databases: list[str] = Field(default_factory=list)
    cloud_technologies: list[str] = Field(default_factory=list)
    tools: list[str] = Field(default_factory=list)
    soft_skills: list[str] = Field(default_factory=list)
    required_certifications: list[str] = Field(default_factory=list)


class JobCompensationInfo(BaseModel):
    salary_min: float | None = None
    salary_max: float | None = None
    currency: str | None = None
    frequency: str | None = None  # annual, monthly, hourly
    lpa_min: float | None = None
    lpa_max: float | None = None
    ctc_text: str | None = None
    stipend_monthly_amount: float | None = None
    stipend_currency: str | None = None
    additional_compensation: str | None = None
    is_disclosed: bool = False


class ExtractedJobPosting(BaseModel):
    """Structured job information parsed deterministically (and optionally AI-assisted)."""

    job_id: str
    job_title: str | None = None
    company_name: str | None = None
    company_website: str | None = None
    company_industry: str | None = None
    department: str | None = None
    job_category: str | None = None
    job_description: str
    original_source: JobSourcePlatform
    location: JobLocationInfo = Field(default_factory=JobLocationInfo)
    employment_type: EmploymentType = EmploymentType.UNKNOWN
    experience_level: ExperienceLevel = ExperienceLevel.UNKNOWN
    min_experience_years: float | None = None
    max_experience_years: float | None = None
    recruitment_drive_type: str | None = None
    education: JobEducationRequirements = Field(default_factory=JobEducationRequirements)
    skills: JobSkillsRequirements = Field(default_factory=JobSkillsRequirements)
    compensation: JobCompensationInfo = Field(default_factory=JobCompensationInfo)
    responsibilities: list[str] = Field(default_factory=list)
    mandatory_qualifications: list[str] = Field(default_factory=list)
    preferred_qualifications: list[str] = Field(default_factory=list)
    application_url: str | None = None
    posted_date: date | None = None
    application_deadline: date | None = None
    selection_process: list[str] = Field(default_factory=list)
    work_authorization_requirement: str | None = None
    sponsorship_available: bool | None = None
    source_reference: str
    external_job_id: str | None = None
    extraction_confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    missing_information: list[str] = Field(default_factory=list)
    ambiguous_review_required: bool = False
    ai_assisted: bool = False
    ai_provider_used: str | None = None


class JobRiskIndicator(BaseModel):
    category: JobRiskCategory
    severity: str = "warning"
    message: str
    evidence: str


class JobQualityReport(BaseModel):
    quality_score: float = Field(default=100.0, ge=0.0, le=100.0)
    risk_indicators: list[JobRiskIndicator] = Field(default_factory=list)
    requires_candidate_caution: bool = False


class JobSourceAttribution(BaseModel):
    source_platform: JobSourcePlatform
    source_reference: str
    external_job_id: str | None = None
    canonical_url: str | None = None
    observed_at: datetime


class NormalizedJobRecord(BaseModel):
    """Normalized, fingerprinted, deduplicated job record ready for matching."""

    job_id: str
    job_fingerprint: str
    repost_group_key: str
    canonical_company: str
    canonical_title: str
    extracted: ExtractedJobPosting
    canonical_application_url: str | None = None
    workflow_status: JobWorkflowStatus = JobWorkflowStatus.JOB_NORMALIZED
    is_expired: bool = False
    is_duplicate: bool = False
    is_repost: bool = False
    is_updated_listing: bool = False
    duplicate_of_job_id: str | None = None
    source_attributions: list[JobSourceAttribution] = Field(default_factory=list)
    quality_report: JobQualityReport = Field(default_factory=JobQualityReport)
    resume_generation_unlocked: bool = False


class CandidateJobDecisionRecord(BaseModel):
    """Explicit candidate decision record gating downstream resume generation."""

    candidate_id: str
    job_id: str
    workflow_status: JobWorkflowStatus
    resume_generation_permitted: bool = False
    application_submitted_externally: bool = False
    decision_reason: str | None = None
    decided_at: datetime
