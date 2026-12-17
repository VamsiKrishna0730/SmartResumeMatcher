import type { ResumeValidationStatus } from "@/lib/dashboard/types";

export const CYCLIC_AI_PROVIDER_ORDER = [
  "OpenRouter",
  "Groq AI",
  "Cerebras",
  "Cloudflare Workers AI",
] as const;

export const PRESERVED_TECHNICAL_TOKENS = ["C++", "C#", ".NET", "Node.js", "CI/CD"] as const;

export const GOOGLE_XYZ_FORMULA = "Accomplished [X], as measured by [Y], by doing [Z]" as const;

export interface ResumePolicyConfiguration {
  columnLayout: "single-column";
  targetPageCount: 1;
  writingMethodology: string;
  preservedTechnicalTokens: readonly string[];
  mandatoryRequirements: readonly string[];
  strictlyProhibited: readonly string[];
  onePageFormattingRules: readonly string[];
}

export const RESUME_POLICY_CONFIG: ResumePolicyConfiguration = {
  columnLayout: "single-column",
  targetPageCount: 1,
  writingMethodology: GOOGLE_XYZ_FORMULA,
  preservedTechnicalTokens: PRESERVED_TECHNICAL_TOKENS,
  mandatoryRequirements: [
    "Single-column ATS-friendly structure rendered on exactly one full page",
    "Balanced margins, readable body typography, and standard section headings",
    "Reverse chronological employment history where applicable",
    "Only verified Candidate Career Memory facts and document-supported claims",
    "Preserve meaningful technical characters (C++, C#, .NET, Node.js, CI/CD)",
    "Use Google XYZ framing with verified qualitative outcomes when metrics are unavailable",
  ],
  strictlyProhibited: [
    "Fabricated experience, achievements, qualifications, or employment dates",
    "Invented numerical percentages, revenue impacts, or fake certifications",
    "Academic projects reclassified as formal employment",
    "Multi-column resume layouts, tables, photographs, emojis, or skill bars",
    "Hidden ATS keywords, keyword stuffing, or artificial content padding",
  ],
  onePageFormattingRules: [
    "Validate PDF and DOCX rendered page counts independently (max 1 page)",
    "Prioritize job-relevant bullets rather than shrinking fonts below readable limits",
    "Eliminate blank overflow pages, clipped text, and excessive empty whitespace",
  ],
};

export type ResumeTypeId =
  "fresher" | "experienced" | "career-transition" | "internship" | "job-specific";

export type LayoutFocusId = "experience" | "skills" | "projects" | "education" | "balanced";

export const FRESHER_DEFAULT_SECTIONS = [
  "Candidate Information",
  "Professional Summary",
  "Technical Skills",
  "Education",
  "Relevant Projects",
  "Internships",
  "Certifications",
  "Achievements",
] as const;

export const EXPERIENCED_DEFAULT_SECTIONS = [
  "Candidate Information",
  "Professional Summary",
  "Core Technical Skills",
  "Professional Experience",
  "Relevant Projects",
  "Education",
  "Certifications",
] as const;

export type GenerationStepStatus =
  | "Pending"
  | "Running"
  | "Completed"
  | "Awaiting candidate input"
  | "Retrying"
  | "Temporarily unavailable"
  | "Failed";

export interface GenerationStepRecord {
  order: number;
  label: string;
  status: GenerationStepStatus;
  detail: string;
}

export type MissingInfoCategory =
  | "project-outcome"
  | "employment-dates"
  | "technical-details"
  | "education-info"
  | "certification"
  | "measurable-achievement"
  | "conflicting-info";

export interface MissingInfoRequest {
  id: string;
  category: MissingInfoCategory;
  placeholderToken: string;
  question: string;
  targetSection: string;
  profileSectionHref: string;
  status: "pending" | "confirmed" | "optional_unavailable";
  candidateInput?: string;
}

export type RoasterSeverity = "Critical" | "High" | "Medium" | "Low" | "Suggestion";

export const ROASTER_CATEGORIES = [
  "ATS compatibility",
  "Job description relevance",
  "Keyword coverage",
  "Professional summary quality",
  "Skills alignment",
  "Experience relevance",
  "Project descriptions",
  "Google XYZ formula usage",
  "Grammar",
  "Spelling",
  "Weak action verbs",
  "Repetition",
  "Unsupported information",
  "Missing candidate information",
  "Formatting consistency",
  "Page overflow",
  "Excessive whitespace",
  "Readability",
] as const;

export type RoasterCategory = (typeof ROASTER_CATEGORIES)[number];

export interface RoasterFinding {
  id: string;
  category: RoasterCategory;
  severity: RoasterSeverity;
  section: string;
  problemDescription: string;
  recommendedCorrection: string;
  candidateEvidenceRequirement: string;
  resolutionStatus: "open" | "queued-for-improver" | "resolved";
  requiresCandidateConfirmation: boolean;
}

export type ExternalAtsStatus =
  | "Awaiting configuration"
  | "Awaiting candidate consent"
  | "Pending submission"
  | "Submitted"
  | "Processing"
  | "Passed"
  | "Below threshold"
  | "Rate limited"
  | "Provider unavailable"
  | "Validation failed"
  | "Revalidation required";

export interface AtsProviderResult {
  providerId: string;
  providerLabel: string;
  configured: boolean;
  availability: "Available" | "Awaiting URL Configuration" | "Temporarily Unavailable";
  submissionStatus: string;
  status: ExternalAtsStatus;
  score: number | null;
  minRequiredScore: number;
  lastChecked: string;
  attemptCount: number;
  resumeVersion: string;
  targetJobId: string;
  candidateId?: string;
  isOutdated?: boolean;
  validatedContentHash?: string;
  failureReason: string | null;
  retryStatus: string | null;
}

export interface StudioResumeSection {
  id: string;
  title: string;
  items: string[];
}

export interface ReleasedResumeContent {
  candidateName: string;
  contactLine: string;
  summary: string;
  pageFormat: "A4" | "Letter";
  sections: StudioResumeSection[];
}

export interface StudioResumeVersion {
  versionNumber: string;
  createdAt: string;
  targetJobId: string;
  targetRole: string;
  targetCompany: string;
  modificationReason: string;
  validationStatus: ResumeValidationStatus;
  previousVersionRef: string | null;
  candidateApprovalStatus: "Approved" | "Pending";
  externalValidationSummary: string | null;
  releasedContent: ReleasedResumeContent | null;
}

export interface StudioResumeRecord {
  id: string;
  title: string;
  targetJobId: string;
  targetCompany: string;
  targetRole: string;
  resumeType: ResumeTypeId;
  layoutFocus: LayoutFocusId;
  createdAt: string;
  updatedAt: string;
  currentVersion: string;
  validationStatus: ResumeValidationStatus;
  candidateAccepted: boolean;
  candidateConsentGiven: boolean;
  requiredFactsComplete: boolean;
  factualVerificationPassed: boolean;
  formattingVerificationPassed: boolean;
  unresolvedPlaceholders: string[];
  hasReleaseBlockingRoasterIssue: boolean;
  requiredProviderIds: string[];
  atsResults: AtsProviderResult[];
  roasterFindings: RoasterFinding[];
  missingInfoRequests: MissingInfoRequest[];
  generationSteps: GenerationStepRecord[];
  versions: StudioResumeVersion[];
  /** Strictly null on locked/unvalidated resumes to prevent pre-validation draft exposure. */
  releasedContent: ReleasedResumeContent | null;
}

export type StudioScenarioId =
  | "active"
  | "no-accepted-jobs"
  | "fresher"
  | "missing-info"
  | "generating"
  | "roaster-running"
  | "improvement-required"
  | "awaiting-validation"
  | "provider-unavailable"
  | "revalidation-required"
  | "locked-resume"
  | "empty-resumes"
  | "offline"
  | "api-error";

export interface StudioWorkspaceBundle {
  isIllustrativePreview: boolean;
  scenario: StudioScenarioId;
  connectionState: "online" | "offline" | "api-error";
  improverRetriesUsed: number;
  improverRetryLimit: number;
  uploadedExistingResumeTitle: string | null;
  resumes: StudioResumeRecord[];
}
