export type DashboardScenarioId =
  | "active"
  | "new-candidate"
  | "incomplete-profile"
  | "pending-validation"
  | "offline"
  | "api-error";

export type WorkArrangement = "Remote" | "Hybrid" | "Onsite";
export type JobSourcePlatform = "LinkedIn" | "Telegram" | "WhatsApp" | "Other";

export type ResumeValidationStatus =
  | "Generating"
  | "Analyzing"
  | "Awaiting external validation"
  | "Improving"
  | "Validation unavailable"
  | "Validation failed"
  | "Validated"
  | "Ready to download";

export interface CandidateProfileSummary {
  firstName: string;
  fullName: string;
  initials: string;
  headline: string;
  careerSummary: string;
  profileCompletion: number;
  nextActionLabel: string;
  nextActionHref: string;
}

export interface DashboardMetrics {
  profileCompletion: number;
  profileCompletionDetail: string;
  matchedOpportunities: number;
  matchedOpportunitiesDetail: string;
  validatedResumes: number;
  validatedResumesDetail: string;
  activeApplications: number;
  activeApplicationsDetail: string;
}

export interface JobOpportunity {
  id: string;
  companyInitials: string;
  companyName: string;
  jobTitle: string;
  location: string;
  employmentType: string;
  workArrangement: WorkArrangement;
  salaryRange: string | null;
  matchPercentage: number;
  matchingSkills: string[];
  missingSkills: string[];
  source: JobSourcePlatform;
  postedDate: string;
  postedSortOrder: number;
  saved: boolean;
  description: string;
  responsibilities: string[];
  requiredQualifications: string[];
  matchExplanation: string;
}

export interface CareerMemoryNode {
  id: "skills" | "education" | "experience" | "projects" | "certifications" | "documents";
  label: string;
  count: number;
  summary: string;
}

export interface CareerMemorySnapshot {
  completeness: number;
  lastSynced: string;
  syncState: "Synced" | "Pending Review" | "Not Initialized";
  nodes: CareerMemoryNode[];
}

export interface AiRecommendationItem {
  id: string;
  title: string;
  description: string;
  actionLabel: string;
  actionHref: string;
  category: "profile" | "document" | "jobs" | "memory" | "projects";
}

export interface ResumeOverviewItem {
  id: string;
  title: string;
  targetRole: string;
  targetCompany: string;
  version: string;
  updatedAt: string;
  validationStatus: ResumeValidationStatus;
  passesExternalAtsGate: boolean;
  externalAtsSummary: string | null;
}

export interface OpportunityActivityPoint {
  period: string;
  matched: number;
  saved: number;
  accepted: number;
}

export interface PipelineStagePoint {
  stage: string;
  count: number;
}

export interface JobSourcePoint {
  source: JobSourcePlatform;
  count: number;
}

export interface SkillCoveragePoint {
  category: string;
  matching: number;
  missing: number;
}

export interface DashboardAnalytics {
  activityByRange: Record<"7d" | "30d" | "90d", OpportunityActivityPoint[]>;
  pipeline: PipelineStagePoint[];
  sources: JobSourcePoint[];
  skillCoverage: SkillCoveragePoint[];
}

export type NotificationCategory =
  "job" | "profile" | "document" | "resume" | "ats" | "application";

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  relativeTime: string;
  read: boolean;
  actionLabel?: string;
  actionHref?: string;
}

export interface DashboardData {
  isIllustrativePreview: boolean;
  scenario: DashboardScenarioId;
  connectionState: "online" | "offline" | "api-error";
  candidate: CandidateProfileSummary;
  metrics: DashboardMetrics;
  jobs: JobOpportunity[];
  careerMemory: CareerMemorySnapshot;
  recommendations: AiRecommendationItem[];
  resumes: ResumeOverviewItem[];
  analytics: DashboardAnalytics;
  notifications: NotificationItem[];
}

export const RELEASED_RESUME_STATUSES: ReadonlySet<ResumeValidationStatus> = new Set([
  "Validated",
  "Ready to download",
]);

export function canExposeResumeContent(item: ResumeOverviewItem): boolean {
  return item.passesExternalAtsGate && RELEASED_RESUME_STATUSES.has(item.validationStatus);
}
