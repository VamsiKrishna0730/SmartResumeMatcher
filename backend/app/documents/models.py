from __future__ import annotations

from enum import StrEnum
from typing import Any, Literal

from pydantic import BaseModel, Field


class SupportedFileFormat(StrEnum):
    """Supported upload and extraction formats."""

    PDF = "PDF"
    DOCX = "DOCX"
    PNG = "PNG"
    JPG = "JPG"
    JPEG = "JPEG"
    TXT = "TXT"


class DocumentCategory(StrEnum):
    """Canonical career document classifications."""

    RESUME = "RESUME"
    SSC_MARKSHEET = "SSC_MARKSHEET"
    INTERMEDIATE_MARKSHEET = "INTERMEDIATE_MARKSHEET"
    UNIVERSITY_MARKSHEET = "UNIVERSITY_MARKSHEET"
    DEGREE_CERTIFICATE = "DEGREE_CERTIFICATE"
    TRANSCRIPT = "TRANSCRIPT"
    INTERNSHIP_CERTIFICATE = "INTERNSHIP_CERTIFICATE"
    EXPERIENCE_LETTER = "EXPERIENCE_LETTER"
    COURSE_CERTIFICATE = "COURSE_CERTIFICATE"
    PROFESSIONAL_CERTIFICATION = "PROFESSIONAL_CERTIFICATION"
    PROJECT_DOCUMENT = "PROJECT_DOCUMENT"
    OFFER_LETTER = "OFFER_LETTER"
    OTHER = "OTHER"
    UNKNOWN = "UNKNOWN"


class DocumentProcessingStatus(StrEnum):
    """Pipeline and terminal document processing states."""

    RECEIVED = "RECEIVED"
    VALIDATING = "VALIDATING"
    VALIDATED = "VALIDATED"
    EXTRACTING_TEXT = "EXTRACTING_TEXT"
    OCR_PROCESSING = "OCR_PROCESSING"
    CLASSIFYING = "CLASSIFYING"
    EXTRACTING_INFORMATION = "EXTRACTING_INFORMATION"
    VERIFYING_IDENTITY = "VERIFYING_IDENTITY"
    CHECKING_CONFLICTS = "CHECKING_CONFLICTS"
    AWAITING_CANDIDATE_REVIEW = "AWAITING_CANDIDATE_REVIEW"
    DUPLICATE = "DUPLICATE"
    UNSUPPORTED = "UNSUPPORTED"
    IDENTITY_MISMATCH = "IDENTITY_MISMATCH"
    EXTRACTION_FAILED = "EXTRACTION_FAILED"
    PARTIALLY_EXTRACTED = "PARTIALLY_EXTRACTED"
    CANCELLED = "CANCELLED"


class ExtractionMethod(StrEnum):
    """Provenance method tracking how a claim or text block was produced."""

    NATIVE_TEXT = "NATIVE_TEXT"
    OCR = "OCR"
    RULE_BASED = "RULE_BASED"
    AI_ASSISTED = "AI_ASSISTED"
    CANDIDATE_CONFIRMED = "CANDIDATE_CONFIRMED"


class IdentityVerificationStatus(StrEnum):
    """Outcome of comparing extracted document identity against verified candidate context."""

    MATCHED = "MATCHED"
    POSSIBLE_MATCH = "POSSIBLE_MATCH"
    MISMATCH = "MISMATCH"
    INSUFFICIENT_INFORMATION = "INSUFFICIENT_INFORMATION"
    REVIEW_REQUIRED = "REVIEW_REQUIRED"


class ValidatedFileInfo(BaseModel):
    """Validated file metadata without leaking sensitive contents."""

    sanitized_filename: str
    original_extension: str
    detected_format: SupportedFileFormat
    mime_type: str
    size_bytes: int
    sha256_fingerprint: str
    page_count: int = 1
    image_width: int | None = None
    image_height: int | None = None
    security_warnings: list[str] = Field(default_factory=list)


class ExtractedPageText(BaseModel):
    """Native text and structural elements extracted from one document page."""

    page_number: int = Field(ge=1)
    text: str = ""
    paragraphs: list[str] = Field(default_factory=list)
    tables: list[list[list[str]]] = Field(default_factory=list)
    headings: list[str] = Field(default_factory=list)
    char_count: int = 0
    needs_ocr: bool = False
    extraction_method: ExtractionMethod = ExtractionMethod.NATIVE_TEXT
    warnings: list[str] = Field(default_factory=list)


class NativeTextExtractionResult(BaseModel):
    """Aggregated native text extraction output across all pages."""

    pages: list[ExtractedPageText] = Field(default_factory=list)
    full_text: str = ""
    metadata: dict[str, str] = Field(default_factory=dict)
    headings: list[str] = Field(default_factory=list)
    tables_count: int = 0
    pages_requiring_ocr: list[int] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)


class OCRRegionResult(BaseModel):
    """Single OCR-detected text region with bounding box and confidence."""

    text: str
    confidence: float = Field(ge=0.0, le=1.0)
    bbox: list[list[float]] = Field(default_factory=list)


class OCRPageResult(BaseModel):
    """OCR result for a scanned page or standalone image."""

    page_number: int = Field(ge=1)
    text: str = ""
    regions: list[OCRRegionResult] = Field(default_factory=list)
    mean_confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    applied_rotation_degrees: int = 0
    preprocessing_steps: list[str] = Field(default_factory=list)
    elapsed_ms: float = 0.0
    warnings: list[str] = Field(default_factory=list)


class ClassificationResult(BaseModel):
    """Document category classification outcome with provenance."""

    category: DocumentCategory = DocumentCategory.UNKNOWN
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)
    method: ExtractionMethod = ExtractionMethod.RULE_BASED
    evidence: list[str] = Field(default_factory=list)
    candidate_correction_allowed: bool = True


class DocumentPersonalInfo(BaseModel):
    full_name: str | None = None
    email: str | None = None
    phone: str | None = None
    location: str | None = None
    linkedin_url: str | None = None
    github_url: str | None = None
    portfolio_url: str | None = None


class DocumentEducationRecord(BaseModel):
    institution: str | None = None
    university: str | None = None
    degree: str | None = None
    branch: str | None = None
    specialization: str | None = None
    start_date: str | None = None
    graduation_date: str | None = None
    passing_year: str | None = None
    cgpa: str | None = None
    cgpa_scale: str | None = None
    percentage: str | None = None
    academic_achievements: list[str] = Field(default_factory=list)
    source_page: int | None = None


class DocumentTechnicalSkills(BaseModel):
    programming_languages: list[str] = Field(default_factory=list)
    frameworks: list[str] = Field(default_factory=list)
    databases: list[str] = Field(default_factory=list)
    cloud_platforms: list[str] = Field(default_factory=list)
    development_tools: list[str] = Field(default_factory=list)
    data_engineering: list[str] = Field(default_factory=list)
    ai_ml: list[str] = Field(default_factory=list)


class DocumentProjectRecord(BaseModel):
    title: str
    description: str | None = None
    technologies: list[str] = Field(default_factory=list)
    candidate_contributions: list[str] = Field(default_factory=list)
    duration: str | None = None
    verified_achievements: list[str] = Field(default_factory=list)
    source_evidence: str | None = None
    source_page: int | None = None


class DocumentExperienceRecord(BaseModel):
    company_name: str
    designation: str | None = None
    employment_type: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    responsibilities: list[str] = Field(default_factory=list)
    achievements: list[str] = Field(default_factory=list)
    technologies: list[str] = Field(default_factory=list)
    source_page: int | None = None


class DocumentCertificationRecord(BaseModel):
    certificate_name: str
    issuing_organization: str | None = None
    issue_date: str | None = None
    expiration_date: str | None = None
    credential_id: str | None = None
    verification_url: str | None = None
    source_page: int | None = None


class MissingFieldEntry(BaseModel):
    field_name: str
    section: str
    reason: str


class TrackedClaim(BaseModel):
    """Source-linked, unverified extracted career claim awaiting candidate review."""

    claim_id: str
    document_fingerprint: str
    document_category: DocumentCategory
    target_category: Literal[
        "personal",
        "education",
        "experience",
        "skills",
        "projects",
        "certifications",
        "achievements",
        "documents",
    ]
    field_label: str
    source_page: int | None = None
    source_location: str
    extracted_value: str
    normalized_value: str
    extraction_method: ExtractionMethod
    confidence: float | None = Field(default=None, ge=0.0, le=1.0)
    verification_status: Literal["extracted_unverified", "awaiting_confirmation"] = (
        "extracted_unverified"
    )
    candidate_confirmation_required: bool = True


class StructuredCareerExtraction(BaseModel):
    """Complete structured career extraction bundle keeping missing gaps explicit."""

    personal: DocumentPersonalInfo = Field(default_factory=DocumentPersonalInfo)
    education: list[DocumentEducationRecord] = Field(default_factory=list)
    technical_skills: DocumentTechnicalSkills = Field(default_factory=DocumentTechnicalSkills)
    projects: list[DocumentProjectRecord] = Field(default_factory=list)
    experience: list[DocumentExperienceRecord] = Field(default_factory=list)
    certifications: list[DocumentCertificationRecord] = Field(default_factory=list)
    missing_information: list[MissingFieldEntry] = Field(default_factory=list)
    claims: list[TrackedClaim] = Field(default_factory=list)
    ai_assisted: bool = False
    ai_provider_used: str | None = None
    warnings: list[str] = Field(default_factory=list)


class CandidateIdentityContext(BaseModel):
    """Verified candidate identity baseline used strictly for mismatch screening."""

    candidate_id: str
    full_name: str
    alternative_names: list[str] = Field(default_factory=list)
    email: str | None = None
    verified_identifiers: list[str] = Field(default_factory=list)


class IdentityVerificationResult(BaseModel):
    """Result of comparing document-extracted identity claims against verified candidate info."""

    status: IdentityVerificationStatus
    name_similarity: float | None = Field(default=None, ge=0.0, le=1.0)
    email_matched: bool | None = None
    extracted_names: list[str] = Field(default_factory=list)
    extracted_emails: list[str] = Field(default_factory=list)
    ingestion_blocked: bool = False
    requires_manual_review: bool = False
    explanation: str


class DocumentConflict(BaseModel):
    """Conflict or duplicate record awaiting explicit candidate resolution."""

    conflict_id: str
    category: str
    field_label: str
    existing_value: str
    existing_source: str
    extracted_value: str
    extracted_source: str
    source_evidence: str
    conflict_category: Literal[
        "duplicate_file",
        "duplicate_record",
        "conflicting_graduation_year",
        "conflicting_cgpa",
        "conflicting_employment_dates",
        "conflicting_institution",
    ]
    recommended_action: str
    resolution: Literal[
        "unresolved",
        "kept_existing",
        "accepted_extracted",
        "edited_manually",
        "review_later",
    ] = "unresolved"


class ProcessingProgressEvent(BaseModel):
    """Real pipeline stage callback payload."""

    stage: DocumentProcessingStatus
    detail: str
    timestamp_epoch: float


class FrontendExtractedFieldView(BaseModel):
    """Matches frontend CareerDocumentRecord.extractedFields contract."""

    id: str
    fieldLabel: str
    value: str
    targetCategory: str
    status: Literal["pending"] = "pending"
    hasConflict: bool = False
    conflictId: str | None = None


class DocumentProcessingResult(BaseModel):
    """Unified output returned by DocumentProcessingPipeline."""

    document_id: str
    candidate_id: str | None = None
    status: DocumentProcessingStatus
    file_info: ValidatedFileInfo | None = None
    native_extraction: NativeTextExtractionResult | None = None
    ocr_results: list[OCRPageResult] = Field(default_factory=list)
    classification: ClassificationResult | None = None
    extracted_career_data: StructuredCareerExtraction | None = None
    identity_verification: IdentityVerificationResult | None = None
    is_duplicate_file: bool = False
    conflicts: list[DocumentConflict] = Field(default_factory=list)
    progress_events: list[ProcessingProgressEvent] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    failure_code: str | None = None
    failure_reason: str | None = None
    temporary_workspace_cleaned: bool = True

    def to_frontend_extracted_fields(self) -> list[dict[str, Any]]:
        """Project TrackedClaim items into Document Manager ExtractedFieldReview shape."""
        if not self.extracted_career_data:
            return []
        conflict_by_label = {c.field_label.lower(): c.conflict_id for c in self.conflicts}
        rows: list[dict[str, Any]] = []
        for claim in self.extracted_career_data.claims:
            cid = conflict_by_label.get(claim.field_label.lower())
            rows.append(
                FrontendExtractedFieldView(
                    id=claim.claim_id,
                    fieldLabel=claim.field_label,
                    value=claim.extracted_value,
                    targetCategory=claim.target_category,
                    hasConflict=cid is not None,
                    conflictId=cid,
                ).model_dump()
            )
        return rows
