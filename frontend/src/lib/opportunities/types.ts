import type {
  CandidateProfileSummary,
  DashboardData,
  JobSourcePlatform,
  NotificationItem,
  ResumeOverviewItem,
  WorkArrangement,
} from "@/lib/dashboard/types";

export type OpportunityScenarioId =
  | "active"
  | "new-candidate"
  | "incomplete-profile"
  | "missing-mandatory"
  | "analysis-pending"
  | "offline"
  | "api-error";

export type EmploymentType = "Full-time" | "Part-time" | "Contract" | "Internship";
export type ExperienceLevel = "Fresher" | "Experienced";
export type CurrencyCode = "USD" | "INR" | "EUR";

export type ExtendedJobSourcePlatform =
  JobSourcePlatform | "Direct Link" | "Manual Entry" | "Partner Feed";

export type JobSourceConnectionStatus =
  | "Connected"
  | "Disconnected"
  | "Authorization required"
  | "Synchronizing"
  | "Rate limited"
  | "Unavailable"
  | "Integration pending";

export interface JobSourceConnection {
  id: string;
  name: string;
  platform: ExtendedJobSourcePlatform;
  status: JobSourceConnectionStatus;
  enabled: boolean;
  lastSynced: string;
  availableCount: number;
  errorMessage?: string;
}

export interface MatchBreakdownScores {
  technicalSkills: number;
  workExperience: number;
  projectRelevance: number;
  education: number;
  roleSimilarity: number;
  locationPreference: number;
  workArrangement: number;
  candidatePreferences: number;
  workAuthorization: number;
}

export interface MatchWeightConfig {
  technicalSkills: number;
  workExperience: number;
  projectRelevance: number;
  education: number;
  roleSimilarity: number;
  locationPreference: number;
  workArrangement: number;
  candidatePreferences: number;
  workAuthorization: number;
}

export type MatchCategory = "Strong Match" | "Needs Additional Skills" | "Missing Mandatory";

export interface OpportunityJob {
  id: string;
  stableGroupId: string;
  duplicateSources?: ExtendedJobSourcePlatform[];
  companyInitials: string;
  companyName: string;
  companySummary: string;
  jobTitle: string;
  keywords: string[];
  category: string;
  location: string;
  country: string;
  stateProvince: string;
  city: string;
  workArrangement: WorkArrangement;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  minExperienceYears: number | null;
  maxExperienceYears: number | null;
  salaryMin: number | null;
  salaryMax: number | null;
  currency: CurrencyCode | null;
  salaryDisplay: string | null;
  postedDate: string;
  postedDaysAgo: number;
  deadline: string | null;
  daysUntilDeadline: number | null;
  isExpired: boolean;
  sourcePlatform: ExtendedJobSourcePlatform;
  sourceChannelName: string;
  applicationUrl: string | null;
  workAuthorizationRequirement: string | null;
  matchPercentage: number | null;
  matchCategory: MatchCategory;
  matchBreakdown: MatchBreakdownScores | null;
  matchingSkills: string[];
  missingSkills: string[];
  missingInformation: string[];
  unmetMandatoryRequirements: string[];
  relevantProjects: string[];
  relevantExperience: string[];
  description: string;
  responsibilities: string[];
  mandatoryQualifications: string[];
  preferredQualifications: string[];
  benefits: string[];
  matchExplanation: string;
  isManualEntry?: boolean;
  isNewlyMatched?: boolean;
  previouslyViewed?: boolean;
  expiredReported?: boolean;
}

export interface SavedJobMetadata {
  jobId: string;
  savedAt: string;
  category: string;
  notes: string;
}

export const APPLICATION_STATUS_ORDER = [
  "Accepted",
  "Resume generation pending",
  "ATS validation pending",
  "Resume ready",
  "Ready to apply",
  "Applied",
  "Under review",
  "Shortlisted",
  "Interview scheduled",
  "Offered",
  "Rejected",
  "Withdrawn",
] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUS_ORDER)[number];

export interface ApplicationHistoryEntry {
  id: string;
  status: ApplicationStatus;
  timestamp: string;
  note: string;
}

export interface FollowUpReminder {
  id: string;
  dueDate: string;
  title: string;
  completed: boolean;
  notes: string;
}

export interface CandidateApplicationRecord {
  id: string;
  jobId: string;
  companyInitials: string;
  companyName: string;
  jobTitle: string;
  location: string;
  workArrangement: WorkArrangement;
  sourcePlatform: ExtendedJobSourcePlatform;
  applicationUrl: string | null;
  jobDescriptionSummary: string;
  status: ApplicationStatus;
  appliedDate: string | null;
  lastUpdated: string;
  associatedResumeId: string | null;
  associatedResumeTitle: string | null;
  associatedResumeVersion: string | null;
  resumePassesExternalAtsGate: boolean;
  externalAtsSummary: string | null;
  recruiterName: string | null;
  recruiterContact: string | null;
  notes: string;
  followUps: FollowUpReminder[];
  history: ApplicationHistoryEntry[];
}

export interface OpportunityAnalyticsData {
  timeline: Array<{ period: string; applications: number; responses: number }>;
}

export interface OpportunityWorkspaceBundle {
  isIllustrativePreview: boolean;
  scenario: OpportunityScenarioId;
  connectionState: "online" | "offline" | "api-error";
  matchingAnalysisStatus: "ready" | "pending" | "unavailable";
  candidate: CandidateProfileSummary;
  profileCompletion: number;
  hasCareerMemory: boolean;
  sources: JobSourceConnection[];
  jobs: OpportunityJob[];
  savedJobs: Record<string, SavedJobMetadata>;
  rejectedJobIds: string[];
  applications: CandidateApplicationRecord[];
  resumes: ResumeOverviewItem[];
  notifications: NotificationItem[];
  baseDashboard: DashboardData;
  analytics: OpportunityAnalyticsData;
}
