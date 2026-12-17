import type { CandidateProfileData } from "@/lib/career/types";

export interface CompletenessMissingItem {
  label: string;
  sectionId: string;
}

export interface ProfileCompletenessResult {
  percentage: number;
  completedCount: number;
  totalCount: number;
  missingSections: CompletenessMissingItem[];
}

export function calculateProfileCompleteness(
  profile: CandidateProfileData
): ProfileCompletenessResult {
  const checks: Array<{ met: boolean; label: string; sectionId: string }> = [
    {
      met: Boolean(
        profile.personal.firstName.trim() &&
        profile.personal.lastName.trim() &&
        profile.personal.email.trim() &&
        profile.personal.headline.trim() &&
        profile.personal.city.trim() &&
        profile.personal.country.trim()
      ),
      label: "Core personal details & location",
      sectionId: "personal",
    },
    {
      met: profile.personal.summary.trim().length >= 30,
      label: "Professional summary",
      sectionId: "personal",
    },
    {
      met: profile.education.length > 0,
      label: "Education record",
      sectionId: "education",
    },
    // Freshers are never penalized for lacking formal employment history.
    ...(profile.track === "experienced"
      ? [
          {
            met: profile.experience.length > 0,
            label: "Professional experience",
            sectionId: "experience",
          },
        ]
      : []),
    {
      met: profile.skills.length >= 3,
      label: "Categorized technical skills (3+)",
      sectionId: "skills",
    },
    {
      met: profile.projects.length > 0,
      label: "Projects",
      sectionId: "projects",
    },
    {
      met:
        profile.preferences.preferredRoles.length > 0 &&
        profile.preferences.workArrangements.length > 0,
      label: "Job preferences",
      sectionId: "preferences",
    },
    {
      met: Boolean(
        profile.links.linkedin.trim() ||
        profile.links.github.trim() ||
        profile.links.portfolio.trim() ||
        profile.links.website.trim()
      ),
      label: "Professional links",
      sectionId: "links",
    },
  ];

  const completedCount = checks.filter((item) => item.met).length;
  const totalCount = checks.length;
  const percentage = totalCount === 0 ? 0 : Math.round((completedCount / totalCount) * 100);
  const missingSections = checks
    .filter((item) => !item.met)
    .map(({ label, sectionId }) => ({ label, sectionId }));

  return {
    percentage,
    completedCount,
    totalCount,
    missingSections,
  };
}

export function calculateNonOverlappingExperienceMonths(
  records: CandidateProfileData["experience"]
): number {
  const intervals: Array<[number, number]> = [];
  const now = new Date();
  const currentMonth = now.getFullYear() * 12 + now.getMonth();

  for (const item of records) {
    const startMatch = /^(\d{4})-(\d{2})$/.exec(item.startDate);
    if (!startMatch) continue;
    const startVal = Number(startMatch[1]) * 12 + (Number(startMatch[2]) - 1);

    let endVal = currentMonth;
    if (!item.currentlyWorking && item.endDate) {
      const endMatch = /^(\d{4})-(\d{2})$/.exec(item.endDate);
      if (endMatch) {
        endVal = Number(endMatch[1]) * 12 + (Number(endMatch[2]) - 1);
      }
    }
    if (endVal >= startVal) {
      intervals.push([startVal, endVal + 1]);
    }
  }

  if (intervals.length === 0) return 0;
  intervals.sort((a, b) => a[0] - b[0]);

  const merged: Array<[number, number]> = [intervals[0]!];
  for (let i = 1; i < intervals.length; i += 1) {
    const next = intervals[i]!;
    const last = merged[merged.length - 1]!;
    if (next[0] <= last[1]) {
      last[1] = Math.max(last[1], next[1]);
    } else {
      merged.push(next);
    }
  }

  return merged.reduce((total, [start, end]) => total + (end - start), 0);
}
