from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from typing import Protocol

from app.documents.models import (
    DocumentConflict,
    StructuredCareerExtraction,
)


@dataclass(frozen=True)
class ExistingEducationFact:
    institution: str
    degree: str | None = None
    passing_year: str | None = None
    cgpa: str | None = None
    source_label: str = "Confirmed Career Memory"


@dataclass(frozen=True)
class ExistingExperienceFact:
    company_name: str
    designation: str | None = None
    start_date: str | None = None
    end_date: str | None = None
    source_label: str = "Confirmed Career Memory"


@dataclass(frozen=True)
class ExistingCertificationFact:
    certificate_name: str
    credential_id: str | None = None
    source_label: str = "Confirmed Career Memory"


@dataclass(frozen=True)
class ExistingProjectFact:
    title: str
    source_label: str = "Confirmed Career Memory"


@dataclass
class CandidateCareerBaseline:
    """Confirmed candidate records used strictly read-only for duplicate & conflict checks."""

    candidate_id: str
    document_fingerprints: set[str] = field(default_factory=set)
    education: list[ExistingEducationFact] = field(default_factory=list)
    experience: list[ExistingExperienceFact] = field(default_factory=list)
    certifications: list[ExistingCertificationFact] = field(default_factory=list)
    projects: list[ExistingProjectFact] = field(default_factory=list)


class CandidateCareerRepository(Protocol):
    """Port interface ready for future Neon PostgreSQL Career Memory persistence."""

    def get_baseline(self, candidate_id: str) -> CandidateCareerBaseline | None: ...

    def register_fingerprint(self, candidate_id: str, sha256: str) -> None: ...


class InMemoryCandidateCareerRepository:
    """Process-local in-memory candidate repository for isolated document testing."""

    def __init__(self) -> None:
        self._store: dict[str, CandidateCareerBaseline] = {}

    def set_baseline(self, baseline: CandidateCareerBaseline) -> None:
        self._store[baseline.candidate_id] = baseline

    def get_baseline(self, candidate_id: str) -> CandidateCareerBaseline | None:
        return self._store.get(candidate_id)

    def register_fingerprint(self, candidate_id: str, sha256: str) -> None:
        baseline = self._store.get(candidate_id)
        if baseline is None:
            baseline = CandidateCareerBaseline(candidate_id=candidate_id)
            self._store[candidate_id] = baseline
        baseline.document_fingerprints.add(sha256)


def detect_duplicates_and_conflicts(
    *,
    baseline: CandidateCareerBaseline | None,
    fingerprint: str,
    extracted: StructuredCareerExtraction,
    source_label: str,
) -> tuple[bool, list[DocumentConflict]]:
    """Compare extracted facts against existing confirmed memory without overwriting records."""
    if baseline is None:
        return False, []

    is_duplicate = fingerprint in baseline.document_fingerprints
    conflicts: list[DocumentConflict] = []

    if is_duplicate:
        conflicts.append(
            DocumentConflict(
                conflict_id=f"conf-{uuid.uuid4().hex[:8]}",
                category="documents",
                field_label="Identical Document Fingerprint (SHA-256)",
                existing_value=fingerprint[:16] + "...",
                existing_source="Existing Candidate Document",
                extracted_value=fingerprint[:16] + "...",
                extracted_source=source_label,
                source_evidence=f"Matching SHA-256 digest {fingerprint[:16]}...",
                conflict_category="duplicate_file",
                recommended_action="Skip duplicate re-ingestion or replace explicitly.",
            )
        )

    # Check Education conflicts & repeated qualifications
    for ext_edu in extracted.education:
        ext_inst_norm = (ext_edu.institution or "").strip().lower()
        ext_deg_norm = (ext_edu.degree or "").strip().lower()
        for existing in baseline.education:
            ex_inst_norm = existing.institution.strip().lower()
            ex_deg_norm = (existing.degree or "").strip().lower()
            same_degree = bool(ext_deg_norm and ex_deg_norm and ext_deg_norm == ex_deg_norm)
            same_inst = bool(
                ext_inst_norm
                and ex_inst_norm
                and (ext_inst_norm in ex_inst_norm or ex_inst_norm in ext_inst_norm)
            )

            if same_degree and not same_inst and ext_edu.institution:
                conflicts.append(
                    DocumentConflict(
                        conflict_id=f"conf-{uuid.uuid4().hex[:8]}",
                        category="education",
                        field_label="Institution Name",
                        existing_value=existing.institution,
                        existing_source=existing.source_label,
                        extracted_value=ext_edu.institution,
                        extracted_source=source_label,
                        source_evidence=f"Page {ext_edu.source_page or 1}",
                        conflict_category="conflicting_institution",
                        recommended_action="Confirm which institution applies before updating.",
                    )
                )

            if (
                (same_inst or same_degree)
                and ext_edu.passing_year
                and existing.passing_year
                and ext_edu.passing_year != existing.passing_year
            ):
                conflicts.append(
                    DocumentConflict(
                        conflict_id=f"conf-{uuid.uuid4().hex[:8]}",
                        category="education",
                        field_label="Graduation / Passing Year",
                        existing_value=existing.passing_year,
                        existing_source=existing.source_label,
                        extracted_value=ext_edu.passing_year,
                        extracted_source=source_label,
                        source_evidence=f"Page {ext_edu.source_page or 1}",
                        conflict_category="conflicting_graduation_year",
                        recommended_action="Verify official graduation year; confirmed kept.",
                    )
                )

            if (
                (same_inst or same_degree)
                and ext_edu.cgpa
                and existing.cgpa
                and ext_edu.cgpa != existing.cgpa
            ):
                conflicts.append(
                    DocumentConflict(
                        conflict_id=f"conf-{uuid.uuid4().hex[:8]}",
                        category="education",
                        field_label="CGPA Value",
                        existing_value=existing.cgpa,
                        existing_source=existing.source_label,
                        extracted_value=ext_edu.cgpa,
                        extracted_source=source_label,
                        source_evidence=f"Page {ext_edu.source_page or 1}",
                        conflict_category="conflicting_cgpa",
                        recommended_action="Keep verified CGPA or accept transcript update.",
                    )
                )

            if (
                same_inst
                and same_degree
                and ext_edu.passing_year == existing.passing_year
                and ext_edu.cgpa == existing.cgpa
            ):
                conflicts.append(
                    DocumentConflict(
                        conflict_id=f"conf-{uuid.uuid4().hex[:8]}",
                        category="education",
                        field_label="Repeated Education Qualification",
                        existing_value=f"{existing.degree or ''} — {existing.institution}".strip(
                            " —"
                        ),
                        existing_source=existing.source_label,
                        extracted_value=f"{ext_edu.degree or ''} — {ext_edu.institution}".strip(
                            " —"
                        ),
                        extracted_source=source_label,
                        source_evidence=f"Page {ext_edu.source_page or 1}",
                        conflict_category="duplicate_record",
                        recommended_action="Link document without creating duplicate entry.",
                    )
                )

    # Check Employment conflicts & duplicates
    for ext_exp in extracted.experience:
        comp_norm = ext_exp.company_name.strip().lower()
        for ex_exp in baseline.experience:
            if comp_norm == ex_exp.company_name.strip().lower():
                dates_differ = bool(
                    (
                        ext_exp.start_date
                        and ex_exp.start_date
                        and ext_exp.start_date != ex_exp.start_date
                    )
                    or (
                        ext_exp.end_date and ex_exp.end_date and ext_exp.end_date != ex_exp.end_date
                    )
                )
                if dates_differ:
                    conflicts.append(
                        DocumentConflict(
                            conflict_id=f"conf-{uuid.uuid4().hex[:8]}",
                            category="experience",
                            field_label="Employment Dates",
                            existing_value=(
                                f"{ex_exp.start_date or '?'} - {ex_exp.end_date or '?'}"
                            ),
                            existing_source=ex_exp.source_label,
                            extracted_value=(
                                f"{ext_exp.start_date or '?'} - {ext_exp.end_date or '?'}"
                            ),
                            extracted_source=source_label,
                            source_evidence=f"Page {ext_exp.source_page or 1}",
                            conflict_category="conflicting_employment_dates",
                            recommended_action="Review tenure dates against experience letter.",
                        )
                    )
                else:
                    conflicts.append(
                        DocumentConflict(
                            conflict_id=f"conf-{uuid.uuid4().hex[:8]}",
                            category="experience",
                            field_label="Duplicate Employment Record",
                            existing_value=ex_exp.company_name,
                            existing_source=ex_exp.source_label,
                            extracted_value=ext_exp.company_name,
                            extracted_source=source_label,
                            source_evidence=f"Page {ext_exp.source_page or 1}",
                            conflict_category="duplicate_record",
                            recommended_action="Attach document without duplicating experience.",
                        )
                    )

    # Check Duplicate Certifications & Projects
    for ext_cert in extracted.certifications:
        for ex_cert in baseline.certifications:
            if (
                ext_cert.certificate_name.strip().lower()
                == ex_cert.certificate_name.strip().lower()
            ):
                conflicts.append(
                    DocumentConflict(
                        conflict_id=f"conf-{uuid.uuid4().hex[:8]}",
                        category="certifications",
                        field_label="Duplicate Certification",
                        existing_value=ex_cert.certificate_name,
                        existing_source=ex_cert.source_label,
                        extracted_value=ext_cert.certificate_name,
                        extracted_source=source_label,
                        source_evidence=f"Page {ext_cert.source_page or 1}",
                        conflict_category="duplicate_record",
                        recommended_action="Avoid duplicate certification record.",
                    )
                )

    for ext_proj in extracted.projects:
        for ex_proj in baseline.projects:
            if ext_proj.title.strip().lower() == ex_proj.title.strip().lower():
                conflicts.append(
                    DocumentConflict(
                        conflict_id=f"conf-{uuid.uuid4().hex[:8]}",
                        category="projects",
                        field_label="Duplicate Project",
                        existing_value=ex_proj.title,
                        existing_source=ex_proj.source_label,
                        extracted_value=ext_proj.title,
                        extracted_source=source_label,
                        source_evidence=f"Page {ext_proj.source_page or 1}",
                        conflict_category="duplicate_record",
                        recommended_action="Attach documentation to existing project record.",
                    )
                )

    return is_duplicate, conflicts
