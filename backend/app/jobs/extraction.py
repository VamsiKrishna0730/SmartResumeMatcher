from __future__ import annotations

import logging
import re
import uuid
from datetime import date, datetime

from pydantic import BaseModel, Field

from app.ai.models import AIMessage, AIRequest, AITaskType, PrivacyClassification
from app.ai.router import CyclicAIRouter
from app.ai.security import sanitize_untrusted_input
from app.core.exceptions import MiniAppError
from app.jobs.models import (
    EmploymentType,
    ExperienceLevel,
    ExtractedJobPosting,
    JobCompensationInfo,
    JobEducationRequirements,
    JobLocationInfo,
    JobSkillsRequirements,
    RawJobItem,
    WorkArrangement,
)
from app.jobs.security import canonicalize_url, validate_external_url
from app.matching.skills import (
    categorize_skills,
    extract_skills_from_text,
    extract_soft_skills_from_text,
    normalize_skill_list,
)

logger = logging.getLogger("mini.jobs.extraction")

_INDIAN_CITIES: dict[str, tuple[str, str]] = {
    "bengaluru": ("Karnataka", "India"),
    "bangalore": ("Karnataka", "India"),
    "hyderabad": ("Telangana", "India"),
    "pune": ("Maharashtra", "India"),
    "mumbai": ("Maharashtra", "India"),
    "chennai": ("Tamil Nadu", "India"),
    "gurugram": ("Haryana", "India"),
    "noida": ("Uttar Pradesh", "India"),
    "delhi": ("Delhi", "India"),
    "kolkata": ("West Bengal", "India"),
}

_INTL_CITIES: dict[str, tuple[str, str]] = {
    "san francisco": ("CA", "United States"),
    "new york": ("NY", "United States"),
    "seattle": ("WA", "United States"),
    "london": ("England", "United Kingdom"),
    "berlin": ("Berlin", "Germany"),
    "toronto": ("ON", "Canada"),
}

_MULTI_HEADER_RE = re.compile(
    r"^(?:\d+[.)]\s+|[-*•]\s+)?(?P<comp>[A-Z][A-Za-z0-9 &.,]{1,45})\s+(?:-|—|–|:|\|)\s+"
    r"(?P<role>[A-Za-z0-9 /+.#-]{3,65}(?:Developer|Engineer|Analyst|Scientist|Intern|"
    r"Trainee|Architect|Manager))\b",
    re.IGNORECASE,
)

_URL_IN_TEXT_RE = re.compile(r"https?://[^\s<>\"')\]]+", re.IGNORECASE)
_LPA_RANGE_RE = re.compile(
    r"(?:CTC\s*[:\-]?\s*)?(?:INR|Rs\.?|₹)?\s*(\d{1,2}(?:\.\d{1,2})?)\s*(?:-|to|–|—)\s*"
    r"(\d{1,2}(?:\.\d{1,2})?)\s*LPA\b",
    re.IGNORECASE,
)
_LPA_SINGLE_RE = re.compile(
    r"(?:CTC\s*[:\-]?\s*)?(?:INR|Rs\.?|₹)?\s*(\d{1,2}(?:\.\d{1,2})?)\s*LPA\b",
    re.IGNORECASE,
)
_STIPEND_RE = re.compile(
    r"(?:stipend\s*[:\-]?\s*)?(?:INR|Rs\.?|₹)?\s*(\d{1,3}(?:,\d{3})+|\d{4,6})\s*"
    r"(?:INR|Rs\.?|₹)?\s*(?:/|\s*per\s*|\s*)\s*(?:month|monthly)(?:\s+stipend)?",
    re.IGNORECASE,
)
_STIPEND_PREFIX_RE = re.compile(
    r"stipend\s*[:\-]?\s*(?:INR|Rs\.?|₹)?\s*(\d{1,3}(?:,\d{3})+|\d{4,6})",
    re.IGNORECASE,
)
_USD_RANGE_RE = re.compile(
    r"\$\s*(\d{2,3}(?:,\d{3})*|\d{2,3}k)\s*(?:-|to|–|—)\s*\$\s*(\d{2,3}(?:,\d{3})*|\d{2,3}k)",
    re.IGNORECASE,
)
_CGPA_REQ_RE = re.compile(
    r"(?:min(?:imum)?\.?\s*(?:cgpa|gpa)|cgpa\s*(?:>=|minimum|above|of)?)\s*[:\-]?\s*"
    r"(\d(?:\.\d{1,2})?)(?:\s*(?:/|out of)\s*10)?",
    re.IGNORECASE,
)
_CGPA_SUFFIX_RE = re.compile(r"(?:min(?:imum)?\.?\s*)(\d(?:\.\d{1,2})?)\s*CGPA\b", re.IGNORECASE)
_PCT_REQ_RE = re.compile(
    r"(?:min(?:imum)?\.?\s*)(\d{2}(?:\.\d{1,2})?)\s*%(?:\s*(?:marks|aggregate))?",
    re.IGNORECASE,
)
_EXP_RANGE_RE = re.compile(
    r"(\d{1,2}(?:\.\d+)?)\s*(?:-|to|–)\s*(\d{1,2}(?:\.\d+)?)\s*(?:\+\s*)?(?:years?|yrs?)\b",
    re.IGNORECASE,
)
_EXP_MIN_RE = re.compile(
    r"(\d{1,2})\s*\+?\s*(?:years?|yrs?)\s+(?:of\s+)?experience\b", re.IGNORECASE
)


class _AIJobSupplement(BaseModel):
    mandatory_skills: list[str] = Field(default_factory=list)
    preferred_skills: list[str] = Field(default_factory=list)
    responsibilities: list[str] = Field(default_factory=list)


def _parse_money_token(token: str) -> float:
    clean = token.strip().lower().replace(",", "")
    if clean.endswith("k"):
        return float(clean[:-1]) * 1000.0
    return float(clean)


def split_multi_job_text(raw_text: str) -> tuple[list[dict[str, str | None]], bool]:
    """Split multi-job recruitment digests into isolated job text segments without cross-leakage."""
    text = raw_text.strip()
    if not text:
        return [], False

    # First check explicit --- / === section dividers
    if re.search(r"(?m)^\s*(?:---+|===+)\s*$", text):
        parts = [p.strip() for p in re.split(r"(?m)^\s*(?:---+|===+)\s*$", text) if p.strip()]
        if len(parts) > 1:
            return [{"company": None, "title": None, "text": p} for p in parts], False

    lines = text.splitlines()
    header_indices: list[tuple[int, str, str]] = []
    for idx, line in enumerate(lines):
        m = _MULTI_HEADER_RE.match(line.strip())
        if m:
            comp = m.group("comp").strip()
            role = m.group("role").strip()
            if not any(
                skip in comp.lower()
                for skip in (
                    "requirement",
                    "qualification",
                    "responsibility",
                    "skill",
                    "experience",
                )
            ):
                header_indices.append((idx, comp, role))

    if len(header_indices) >= 2:
        segments: list[dict[str, str | None]] = []
        for pos, (start_idx, comp, role) in enumerate(header_indices):
            end_idx = header_indices[pos + 1][0] if pos + 1 < len(header_indices) else len(lines)
            block_text = "\n".join(lines[start_idx:end_idx]).strip()
            segments.append({"company": comp, "title": role, "text": block_text})
        ambiguous = header_indices[0][0] > 0
        return segments, ambiguous

    return [{"company": None, "title": None, "text": text}], False


def _parse_deadline_in_text(text: str) -> date | None:
    iso_m = re.search(
        r"(?:deadline|apply\s+before|last\s+date|closing\s+date)\s*[:\-]?\s*(\d{4}-\d{2}-\d{2})",
        text,
        re.IGNORECASE,
    )
    if iso_m:
        try:
            return date.fromisoformat(iso_m.group(1))
        except ValueError:
            pass

    dmy_m = re.search(
        r"(?:deadline|apply\s+before|last\s+date|closing\s+date)\s*[:\-]?\s*"
        r"(\d{1,2}\s+(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4})",
        text,
        re.IGNORECASE,
    )
    if dmy_m:
        for fmt in ("%d %b %Y", "%d %B %Y"):
            try:
                return datetime.strptime(dmy_m.group(1).strip(), fmt).date()
            except ValueError:
                continue
    return None


def _split_required_preferred_sections(text: str) -> tuple[str, str, list[str], list[str]]:
    req_lines: list[str] = []
    pref_lines: list[str] = []
    req_quals: list[str] = []
    pref_quals: list[str] = []
    mode = "required"

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        lower = line.lower()
        if any(
            marker in lower
            for marker in (
                "preferred",
                "good to have",
                "nice to have",
                "bonus",
                "plus:",
                "optional skills",
            )
        ):
            mode = "preferred"
            pref_lines.append(line)
            continue
        if any(
            marker in lower
            for marker in ("required", "mandatory", "must have", "requirements", "qualifications")
        ):
            mode = "required"
            req_lines.append(line)
            continue

        if mode == "preferred":
            pref_lines.append(line)
            if line.startswith(("-", "*", "•")):
                pref_quals.append(line.lstrip("-*• ").strip())
        else:
            req_lines.append(line)
            if line.startswith(("-", "*", "•")):
                req_quals.append(line.lstrip("-*• ").strip())

    return "\n".join(req_lines), "\n".join(pref_lines), req_quals, pref_quals


def _extract_location(text: str, location_hint: str | None) -> JobLocationInfo:
    combined = f"{location_hint or ''}\n{text}"
    lower = combined.lower()

    if "remote" in lower or "work from home" in lower:
        arrangement = WorkArrangement.REMOTE
    elif "hybrid" in lower:
        arrangement = WorkArrangement.HYBRID
    elif (
        "onsite" in lower or "on-site" in lower or "work from office" in lower or "walk-in" in lower
    ):
        arrangement = WorkArrangement.ONSITE
    else:
        arrangement = WorkArrangement.UNKNOWN

    city: str | None = None
    state: str | None = None
    country: str | None = None

    for key, (st, ctry) in _INDIAN_CITIES.items():
        if re.search(rf"\b{key}\b", lower):
            city = "Bengaluru" if key == "bangalore" else key.title()
            state, country = st, ctry
            break

    if city is None:
        for key, (st, ctry) in _INTL_CITIES.items():
            if re.search(rf"\b{key}\b", lower):
                city = key.title()
                state, country = st, ctry
                break

    if country is None:
        if "india" in lower or "lpa" in lower or "inr" in lower or "₹" in lower:
            country = "India"
        elif "united states" in lower or "usa" in lower:
            country = "United States"
        elif "uk" in lower or "united kingdom" in lower:
            country = "United Kingdom"

    if arrangement == WorkArrangement.UNKNOWN and city is not None:
        arrangement = WorkArrangement.ONSITE

    reloc: bool | None = (
        True if "relocation required" in lower or "willing to relocate" in lower else None
    )
    return JobLocationInfo(
        country=country,
        state=state,
        city=city,
        work_arrangement=arrangement,
        relocation_required=reloc,
        raw_location=location_hint or city,
    )


def _extract_compensation(text: str) -> JobCompensationInfo:
    lpa_range = _LPA_RANGE_RE.search(text)
    if lpa_range:
        lo, hi = float(lpa_range.group(1)), float(lpa_range.group(2))
        return JobCompensationInfo(
            salary_min=lo * 100_000.0,
            salary_max=hi * 100_000.0,
            currency="INR",
            frequency="annual",
            lpa_min=lo,
            lpa_max=hi,
            ctc_text=lpa_range.group(0).strip(),
            is_disclosed=True,
        )

    lpa_one = _LPA_SINGLE_RE.search(text)
    if lpa_one:
        val = float(lpa_one.group(1))
        return JobCompensationInfo(
            salary_min=val * 100_000.0,
            salary_max=val * 100_000.0,
            currency="INR",
            frequency="annual",
            lpa_min=val,
            lpa_max=val,
            ctc_text=lpa_one.group(0).strip(),
            is_disclosed=True,
        )

    stipend_m = _STIPEND_RE.search(text) or _STIPEND_PREFIX_RE.search(text)
    if stipend_m:
        amt = float(stipend_m.group(1).replace(",", ""))
        return JobCompensationInfo(
            stipend_monthly_amount=amt,
            stipend_currency="INR",
            currency="INR",
            frequency="monthly",
            is_disclosed=True,
        )

    usd_m = _USD_RANGE_RE.search(text)
    if usd_m:
        lo = _parse_money_token(usd_m.group(1))
        hi = _parse_money_token(usd_m.group(2))
        return JobCompensationInfo(
            salary_min=lo,
            salary_max=hi,
            currency="USD",
            frequency="annual",
            is_disclosed=True,
        )

    return JobCompensationInfo(is_disclosed=False)


def extract_single_job_deterministic(
    *,
    block_text: str,
    raw_item: RawJobItem,
    company_override: str | None = None,
    title_override: str | None = None,
    ambiguous: bool = False,
) -> ExtractedJobPosting:
    """Parse one clean job announcement into structured fields without fabricating gaps."""
    lower = block_text.lower()
    company = company_override or raw_item.company_hint
    title = title_override or raw_item.title_hint

    if not company or not title:
        first_line = block_text.splitlines()[0].strip() if block_text.splitlines() else ""
        header_m = _MULTI_HEADER_RE.match(first_line)
        if header_m:
            company = company or header_m.group("comp").strip()
            title = title or header_m.group("role").strip()

    if not company:
        comp_m = re.search(
            r"(?:Company|Organization|Employer)\s*[:\-]\s*([A-Z][A-Za-z0-9 &.,\-]{1,55})",
            block_text,
        )
        if comp_m:
            company = comp_m.group(1).strip()

    if not title:
        role_m = re.search(
            r"(?:Role|Job\s+Title|Position|Hiring\s+for)\s*[:\-]\s*([A-Za-z0-9 /+.#\-]{3,65})",
            block_text,
            re.IGNORECASE,
        )
        if role_m:
            title = role_m.group(1).strip()

    # Employment type & drive style
    drive_type: str | None = None
    if "off-campus" in lower or "off campus" in lower:
        drive_type = "Off-campus drive"
    elif "campus placement" in lower:
        drive_type = "Campus placement"
    elif "walk-in" in lower or "walk in" in lower:
        drive_type = "Walk-in drive"
    elif "graduate trainee" in lower:
        drive_type = "Graduate trainee"
    elif "fresher" in lower:
        drive_type = "Fresher hiring"

    if "internship" in lower and "ppo" in lower:
        emp_type = EmploymentType.INTERNSHIP_PPO
    elif "intern" in lower:
        emp_type = EmploymentType.INTERNSHIP
    elif "contract" in lower:
        emp_type = EmploymentType.CONTRACT
    elif "part-time" in lower or "part time" in lower:
        emp_type = EmploymentType.PART_TIME
    elif "full-time" in lower or "full time" in lower or "graduate trainee" in lower:
        emp_type = EmploymentType.FULL_TIME
    else:
        emp_type = EmploymentType.FULL_TIME if "lpa" in lower else EmploymentType.UNKNOWN

    # Experience bounds
    exp_range = _EXP_RANGE_RE.search(block_text)
    exp_min = _EXP_MIN_RE.search(block_text)
    min_exp: float | None = None
    max_exp: float | None = None
    if exp_range:
        min_exp, max_exp = float(exp_range.group(1)), float(exp_range.group(2))
    elif exp_min:
        min_exp = float(exp_min.group(1))
    elif (
        "fresher" in lower
        or drive_type is not None
        or emp_type in (EmploymentType.INTERNSHIP, EmploymentType.INTERNSHIP_PPO)
    ):
        min_exp = 0.0

    if min_exp == 0.0 or "fresher" in lower or drive_type is not None:
        exp_level = ExperienceLevel.FRESHER
    elif min_exp is not None and min_exp > 0:
        exp_level = ExperienceLevel.EXPERIENCED
    else:
        exp_level = ExperienceLevel.UNKNOWN

    # Education requirements (including Indian batch, branch, CGPA, %, backlogs)
    req_degrees: list[str] = []
    for deg in ("B.Tech", "B.E.", "M.Tech", "MCA", "B.Sc", "Bachelor's", "Master's"):
        if re.search(rf"\b{re.escape(deg.rstrip('.'))}\.?\b", block_text, re.IGNORECASE):
            req_degrees.append(deg)

    branches: list[str] = []
    for br in (
        "CSE",
        "Computer Science",
        "IT",
        "Information Technology",
        "ECE",
        "EEE",
        "AI/ML",
        "Data Science",
    ):
        if re.search(rf"\b{re.escape(br)}\b", block_text, re.IGNORECASE):
            branches.append(br)

    batches = (
        sorted({int(y) for y in re.findall(r"\b(202[3-9])\b", block_text)})
        if re.search(r"batch|graduate|graduating|passout|class of", lower)
        else []
    )

    cgpa_m = _CGPA_REQ_RE.search(block_text) or _CGPA_SUFFIX_RE.search(block_text)
    pct_m = _PCT_REQ_RE.search(block_text)
    backlog_allowed: bool | None = None
    if "no active backlog" in lower or "0 active backlog" in lower or "zero backlog" in lower:
        backlog_allowed = False
    bond_m = re.search(r"service agreement[^.\n]{0,80}", block_text, re.IGNORECASE)

    education = JobEducationRequirements(
        required_degrees=req_degrees,
        eligible_branches=branches,
        graduation_batches=batches,
        minimum_cgpa=float(cgpa_m.group(1)) if cgpa_m else None,
        minimum_percentage=float(pct_m.group(1)) if pct_m else None,
        backlog_allowed=backlog_allowed,
        service_agreement_info=bond_m.group(0).strip() if bond_m else None,
    )

    # Skills: separate mandatory vs preferred
    req_text, pref_text, req_quals, pref_quals = _split_required_preferred_sections(block_text)
    mandatory_skills = extract_skills_from_text(req_text)
    preferred_skills = [s for s in extract_skills_from_text(pref_text) if s not in mandatory_skills]
    all_skills = normalize_skill_list([*mandatory_skills, *preferred_skills])
    cats = categorize_skills(all_skills)
    req_certs = re.findall(
        r"\b(AWS Certified [A-Za-z0-9 \-]+|CKA|CKAD|AZ-\d{3}|GCP Certified [A-Za-z0-9 \-]+)\b",
        block_text,
    )

    skills = JobSkillsRequirements(
        mandatory_skills=mandatory_skills,
        preferred_skills=preferred_skills,
        programming_languages=cats["programming_languages"],
        frameworks=cats["frameworks"],
        databases=cats["databases"],
        cloud_technologies=cats["cloud_technologies"],
        tools=cats["tools"],
        soft_skills=extract_soft_skills_from_text(block_text),
        required_certifications=list(dict.fromkeys(c.strip() for c in req_certs)),
    )

    compensation = _extract_compensation(block_text)
    location = _extract_location(block_text, raw_item.location_hint)

    # URL scoped strictly to this block (unless single-job raw hint exists)
    block_urls = _URL_IN_TEXT_RE.findall(block_text)
    app_url: str | None = block_urls[0] if block_urls else raw_item.application_url_hint
    if app_url:
        try:
            app_url = canonicalize_url(validate_external_url(app_url))
        except Exception:
            app_url = None

    deadline = raw_item.deadline_hint or _parse_deadline_in_text(block_text)

    work_auth: str | None = None
    if "us work authorization" in lower or "authorized to work in the us" in lower:
        work_auth = "US Work Authorization"
    elif "indian citizen" in lower or "authorized to work in india" in lower:
        work_auth = "India Work Authorization"

    sponsorship: bool | None = None
    if "no sponsorship" in lower or "cannot sponsor" in lower:
        sponsorship = False
    elif "visa sponsorship available" in lower:
        sponsorship = True

    missing_info: list[str] = []
    if not company:
        missing_info.append("company_name")
    if not title:
        missing_info.append("job_title")
    if not compensation.is_disclosed:
        missing_info.append("salary_not_disclosed")
    if not app_url:
        missing_info.append("application_url")
    if not mandatory_skills:
        missing_info.append("mandatory_skills")

    filled_signals = sum(
        bool(x)
        for x in (
            company,
            title,
            mandatory_skills,
            location.city or location.work_arrangement != WorkArrangement.UNKNOWN,
            app_url,
        )
    )
    conf = round(min(0.95, 0.25 + filled_signals * 0.14), 2)

    return ExtractedJobPosting(
        job_id=f"job-{uuid.uuid4().hex[:12]}",
        job_title=title,
        company_name=company,
        job_description=block_text,
        original_source=raw_item.source_platform,
        location=location,
        employment_type=emp_type,
        experience_level=exp_level,
        min_experience_years=min_exp,
        max_experience_years=max_exp,
        recruitment_drive_type=drive_type,
        education=education,
        skills=skills,
        compensation=compensation,
        mandatory_qualifications=req_quals,
        preferred_qualifications=pref_quals,
        application_url=app_url,
        posted_date=raw_item.posted_at.date() if raw_item.posted_at else None,
        application_deadline=deadline,
        work_authorization_requirement=work_auth,
        sponsorship_available=sponsorship,
        source_reference=raw_item.source_reference,
        external_job_id=raw_item.external_job_id,
        extraction_confidence=conf,
        missing_information=missing_info,
        ambiguous_review_required=ambiguous,
    )


class JobDescriptionExtractor:
    """Multi-job splitter & deterministic JD extractor with optional cyclic AI enrichment."""

    def __init__(self, *, ai_router: CyclicAIRouter | None = None) -> None:
        self.ai_router = ai_router

    async def extract_jobs(
        self,
        raw_item: RawJobItem,
        *,
        use_ai_enrichment: bool = False,
    ) -> list[ExtractedJobPosting]:
        segments, is_ambiguous = split_multi_job_text(raw_item.raw_text)
        extracted: list[ExtractedJobPosting] = []

        for idx, seg in enumerate(segments):
            block_txt = str(seg["text"] or "").strip()
            if not block_txt:
                continue
            item_for_block = raw_item
            if len(segments) > 1:
                # Never reuse parent URL hint blindly across different jobs in a multi-job digest
                ext_id = f"{raw_item.external_job_id or raw_item.source_reference}:{idx + 1}"
                item_for_block = raw_item.model_copy(
                    update={"application_url_hint": None, "external_job_id": ext_id}
                )
            posting = extract_single_job_deterministic(
                block_text=block_txt,
                raw_item=item_for_block,
                company_override=seg.get("company"),
                title_override=seg.get("title"),
                ambiguous=is_ambiguous,
            )

            if use_ai_enrichment and self.ai_router is not None:
                await self._enrich_with_ai(posting)

            extracted.append(posting)

        return extracted

    async def _enrich_with_ai(self, posting: ExtractedJobPosting) -> None:
        sanitized = sanitize_untrusted_input(
            posting.job_description[:4000], source_label="job_description"
        )
        req = AIRequest(
            request_id=f"{posting.job_id}-ai",
            task_type=AITaskType.JOB_DESCRIPTION_ANALYSIS,
            privacy_classification=PrivacyClassification.JOB_POSTING_EXTERNAL,
            candidate_consent_granted=True,
            require_json=True,
            messages=[
                AIMessage(
                    role="user",
                    content=(
                        "Extract mandatory_skills, preferred_skills, and responsibilities. "
                        "Do not invent salary or rules.\n\n"
                        f"{sanitized}"
                    ),
                )
            ],
        )
        try:
            res = await self.ai_router.execute(req, response_model=_AIJobSupplement)
            supp = _AIJobSupplement.model_validate(res.structured_data or {})
            posting.ai_assisted = True
            posting.ai_provider_used = res.provider_used
            if supp.responsibilities and not posting.responsibilities:
                posting.responsibilities = supp.responsibilities[:10]
        except (MiniAppError, Exception) as exc:
            logger.info(
                "Job AI enrichment skipped (%s); deterministic parse kept", type(exc).__name__
            )
