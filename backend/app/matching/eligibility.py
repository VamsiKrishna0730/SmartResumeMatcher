from __future__ import annotations

from app.jobs.models import EmploymentType, ExperienceLevel, ExtractedJobPosting
from app.matching.experience import calculate_verified_experience
from app.matching.models import (
    CandidateMatchingContext,
    EligibilityEvaluationResult,
    EligibilityStatus,
)
from app.matching.skills import normalize_skill_list


def _normalize_degree(deg: str) -> str:
    clean = deg.lower().replace(".", "").strip()
    if "btech" in clean or "bachelor of technology" in clean or clean == "be":
        return "btech_be"
    if "mtech" in clean or "master of technology" in clean or clean == "ms":
        return "mtech_ms"
    if "bsc" in clean or "bachelor of science" in clean:
        return "bsc"
    if "mca" in clean:
        return "mca"
    return clean


def evaluate_candidate_eligibility(
    candidate: CandidateMatchingContext,
    job: ExtractedJobPosting,
) -> EligibilityEvaluationResult:
    """Evaluate mandatory eligibility rules separately from weighted percentage scores."""
    passed: list[str] = []
    unmet: list[str] = []
    review_items: list[str] = []
    missing_info: list[str] = []

    edu_reqs = job.education
    cand_edus = candidate.education

    # 1. Graduation batch check
    if edu_reqs.graduation_batches:
        years = [e.graduation_year for e in cand_edus if e.graduation_year is not None]
        if not years:
            missing_info.append(
                f"Graduation year needed to verify eligible batches {edu_reqs.graduation_batches}."
            )
        elif any(y in edu_reqs.graduation_batches for y in years):
            passed.append(f"Graduation batch matches {edu_reqs.graduation_batches}.")
        else:
            unmet.append(
                f"Graduation batch {years} does not match required {edu_reqs.graduation_batches}."
            )

    # 2. Required degree check
    if edu_reqs.required_degrees:
        if not cand_edus:
            missing_info.append(f"Education record needed for degree {edu_reqs.required_degrees}.")
        else:
            req_norms = {_normalize_degree(d) for d in edu_reqs.required_degrees}
            cand_norms = {_normalize_degree(e.degree) for e in cand_edus}
            if req_norms & cand_norms:
                passed.append("Degree requirement satisfied.")
            else:
                unmet.append(
                    f"Candidate degree(s) {[e.degree for e in cand_edus]} do not match "
                    f"required {edu_reqs.required_degrees}."
                )

    # 3. Eligible branch check
    if edu_reqs.eligible_branches:
        branches = [e.branch.lower() for e in cand_edus if e.branch]
        if not branches:
            missing_info.append(
                f"Academic branch needed to verify eligible branches {edu_reqs.eligible_branches}."
            )
        elif any(
            any(eb.lower() in b or b in eb.lower() for eb in edu_reqs.eligible_branches)
            for b in branches
        ):
            passed.append("Academic branch eligible.")
        else:
            unmet.append(
                f"Branch {[e.branch for e in cand_edus]} outside {edu_reqs.eligible_branches}."
            )

    # 4. Minimum CGPA check (never converts percentage <-> CGPA without rule)
    if edu_reqs.minimum_cgpa is not None:
        cgpas = [e.cgpa for e in cand_edus if e.cgpa is not None]
        if not cgpas:
            missing_info.append(
                f"Verified CGPA missing (minimum {edu_reqs.minimum_cgpa} required)."
            )
        elif max(cgpas) >= edu_reqs.minimum_cgpa:
            passed.append(f"CGPA {max(cgpas)} meets minimum {edu_reqs.minimum_cgpa}.")
        else:
            unmet.append(f"CGPA {max(cgpas)} is below required minimum {edu_reqs.minimum_cgpa}.")

    # 5. Minimum Percentage check
    if edu_reqs.minimum_percentage is not None:
        pcts = [e.percentage for e in cand_edus if e.percentage is not None]
        if not pcts:
            missing_info.append(
                f"Verified percentage missing (minimum {edu_reqs.minimum_percentage}% required)."
            )
        elif max(pcts) >= edu_reqs.minimum_percentage:
            passed.append(f"Percentage {max(pcts)}% meets minimum {edu_reqs.minimum_percentage}%.")
        else:
            unmet.append(
                f"Percentage {max(pcts)}% is below required minimum {edu_reqs.minimum_percentage}%."
            )

    # 6. Backlog restriction check
    if edu_reqs.backlog_allowed is False:
        backlog_flags = [
            e.has_active_backlogs for e in cand_edus if e.has_active_backlogs is not None
        ]
        if not backlog_flags:
            missing_info.append("Active backlog status confirmation needed (no backlogs allowed).")
        elif any(flag is True for flag in backlog_flags):
            unmet.append("Active backlogs violate zero-backlog eligibility policy.")
        else:
            passed.append("Zero active backlogs confirmed.")

    # 7. Experience requirement check (strictly separates internship from full-time)
    exp_summary = calculate_verified_experience(candidate.experience)
    if job.min_experience_years is not None and job.min_experience_years > 0:
        is_internship = job.employment_type in (
            EmploymentType.INTERNSHIP,
            EmploymentType.INTERNSHIP_PPO,
        )
        effective_years = (
            round(
                (exp_summary.total_unique_professional_months + exp_summary.internship_months)
                / 12.0,
                2,
            )
            if is_internship
            else exp_summary.total_unique_professional_years
        )
        if effective_years >= job.min_experience_years:
            passed.append(
                f"Verified experience ({effective_years} yrs) meets {job.min_experience_years} yrs."
            )
        elif effective_years >= job.min_experience_years * 0.75:
            review_items.append(
                f"Experience {effective_years} yrs slightly below {job.min_experience_years} yrs."
            )
        else:
            unmet.append(
                f"Verified professional experience ({effective_years} yrs) below minimum "
                f"{job.min_experience_years} yrs."
            )
    elif job.experience_level == ExperienceLevel.FRESHER:
        passed.append("Fresher-eligible opening.")

    # 8. Mandatory certification check
    if job.skills.required_certifications:
        cand_certs = {c.lower() for c in candidate.certifications}
        missing_certs = [
            rc
            for rc in job.skills.required_certifications
            if not any(rc.lower() in cc or cc in rc.lower() for cc in cand_certs)
        ]
        if missing_certs:
            unmet.append(f"Missing mandatory certification(s): {', '.join(missing_certs)}.")
        else:
            passed.append("Required certifications verified.")

    # 9. Work authorization / sponsorship check
    if job.work_authorization_requirement:
        req_auth = job.work_authorization_requirement.lower()
        if not candidate.work_authorization_countries:
            missing_info.append(
                f"Work authorization status missing ({job.work_authorization_requirement})."
            )
        else:
            cand_auths = {c.lower() for c in candidate.work_authorization_countries}
            if any(ca in req_auth for ca in cand_auths):
                passed.append("Work authorization aligns with job country requirement.")
            elif job.sponsorship_available is False and candidate.requires_sponsorship is True:
                unmet.append("Role does not provide visa sponsorship.")
            else:
                review_items.append("Verify work authorization compatibility for target region.")

    # Determine final EligibilityStatus
    if unmet:
        status = EligibilityStatus.INELIGIBLE
    elif review_items:
        status = EligibilityStatus.REQUIRES_REVIEW
    elif missing_info:
        status = EligibilityStatus.INSUFFICIENT_INFORMATION
    else:
        status = EligibilityStatus.ELIGIBLE

    return EligibilityEvaluationResult(
        status=status,
        passed_checks=normalize_skill_list(passed),
        unmet_requirements=unmet,
        review_required_items=review_items,
        missing_candidate_information=missing_info,
    )
