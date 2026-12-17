import type {
  AnswerLibraryCategory,
  ApplyAgentFieldGroup,
  ApplyAgentScenarioId,
} from "@/lib/apply-agent/types";

export const APPLY_FIELD_GROUP_LABELS: Record<ApplyAgentFieldGroup, string> = {
  personal: "Personal information",
  contact: "Contact information",
  education: "Education",
  experience: "Work experience",
  links: "Professional links",
  skills: "Skills",
  preferences: "Employment preferences",
  "work-authorization": "Work authorization",
  questions: "Additional application questions",
  resume: "Resume attachment",
};

export const APPLY_FIELD_GROUP_ORDER: ApplyAgentFieldGroup[] = [
  "personal",
  "contact",
  "education",
  "experience",
  "links",
  "skills",
  "preferences",
  "work-authorization",
  "questions",
  "resume",
];

export const ANSWER_LIBRARY_CATEGORIES: AnswerLibraryCategory[] = [
  "Personal information",
  "Education",
  "Employment",
  "Availability",
  "Relocation",
  "Salary expectations",
  "Work authorization",
  "Professional links",
  "Custom application questions",
];

export const APPLY_SCENARIO_LABELS: Record<ApplyAgentScenarioId, string> = {
  "complete-profile": "Complete Verified Profile",
  "incomplete-profile": "Incomplete Profile Gaps",
  "unknown-university": "University Not Listed (Fallback)",
  "missing-test-scores": "Unknown Test Scores (SAT/ACT)",
  "missing-work-auth": "Missing Work Authorization Answers",
  "multiple-eligible-resumes": "Multiple Eligible Resumes",
  "locked-resume": "Locked Unvalidated Resume",
  "unsupported-fields": "Unsupported Form Fields",
};
