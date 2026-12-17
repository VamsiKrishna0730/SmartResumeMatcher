from __future__ import annotations

from datetime import date

from app.matching.models import CandidateEmploymentEntry, ExperienceCalculationSummary


def _months_between(start: date, end: date) -> int:
    if end <= start:
        return 0
    total = (end.year - start.year) * 12 + (end.month - start.month)
    if end.day >= start.day:
        total += 1
    return max(0, total)


def _merge_intervals(intervals: list[tuple[date, date]]) -> tuple[list[tuple[date, date]], bool]:
    if not intervals:
        return [], False
    ordered = sorted(intervals, key=lambda pair: (pair[0], pair[1]))
    merged: list[tuple[date, date]] = [ordered[0]]
    overlapped = False
    for start, end in ordered[1:]:
        prev_start, prev_end = merged[-1]
        if start < prev_end:
            overlapped = True
            merged[-1] = (prev_start, max(prev_end, end))
        else:
            merged.append((start, end))
    return merged, overlapped


def calculate_verified_experience(
    entries: list[CandidateEmploymentEntry],
    *,
    reference_date: date | None = None,
    relevant_keywords: set[str] | None = None,
) -> ExperienceCalculationSummary:
    """Calculate non-overlapping verified duration keeping internships separate from full-time."""
    ref = reference_date or date.today()
    prof_intervals: list[tuple[date, date]] = []
    intern_intervals: list[tuple[date, date]] = []
    freelance_intervals: list[tuple[date, date]] = []
    relevant_intervals: list[tuple[date, date]] = []

    rel_lower = {k.lower() for k in (relevant_keywords or set())}

    for entry in entries:
        end = ref if entry.is_current or entry.end_date is None else entry.end_date
        if end <= entry.start_date:
            continue
        emp_type = entry.employment_type.strip().lower()
        is_relevant = bool(
            rel_lower
            and (
                any(s.lower() in rel_lower for s in entry.skills_used)
                or any(t.lower() in rel_lower for t in entry.domain_tags)
                or any(tok in entry.designation.lower() for tok in rel_lower)
            )
        )

        if "intern" in emp_type:
            intern_intervals.append((entry.start_date, end))
            if is_relevant:
                relevant_intervals.append((entry.start_date, end))
        elif "freelance" in emp_type:
            freelance_intervals.append((entry.start_date, end))
            prof_intervals.append((entry.start_date, end))
            if is_relevant:
                relevant_intervals.append((entry.start_date, end))
        else:
            prof_intervals.append((entry.start_date, end))
            if is_relevant:
                relevant_intervals.append((entry.start_date, end))

    merged_prof, had_overlap = _merge_intervals(prof_intervals)
    merged_intern, intern_overlap = _merge_intervals(intern_intervals)
    merged_free, _ = _merge_intervals(freelance_intervals)
    merged_rel, _ = _merge_intervals(relevant_intervals)

    prof_months = sum(_months_between(s, e) for s, e in merged_prof)
    intern_months = sum(_months_between(s, e) for s, e in merged_intern)
    free_months = sum(_months_between(s, e) for s, e in merged_free)
    rel_months = sum(_months_between(s, e) for s, e in merged_rel)

    return ExperienceCalculationSummary(
        total_unique_professional_months=prof_months,
        total_unique_professional_years=round(prof_months / 12.0, 2),
        internship_months=intern_months,
        freelance_months=free_months,
        relevant_professional_months=rel_months,
        has_overlapping_intervals=had_overlap or intern_overlap,
    )
