export type ApplyAgentScenarioId =
  | "complete-profile"
  | "incomplete-profile"
  | "unknown-university"
  | "missing-test-scores"
  | "missing-work-auth"
  | "multiple-eligible-resumes"
  | "locked-resume"
  | "unsupported-fields";

export type ApplyAgentFieldGroup =
  | "personal"
  | "contact"
  | "education"
  | "experience"
  | "links"
  | "skills"
  | "preferences"
  | "work-authorization"
  | "questions"
  | "resume";

export type ApplyAgentFieldStatus =
  "Filled" | "Verified" | "Missing" | "Requires confirmation" | "Unsupported" | "User corrected";

export type AnswerLibraryCategory =
  | "Personal information"
  | "Education"
  | "Employment"
  | "Availability"
  | "Relocation"
  | "Salary expectations"
  | "Work authorization"
  | "Professional links"
  | "Custom application questions";

export interface AnswerLibraryEntry {
  id: string;
  question: string;
  answer: string;
  category: AnswerLibraryCategory;
  reusePermitted: boolean;
  sensitiveDeclaration: boolean;
  confirmedForReuse: boolean;
  verified: boolean;
  lastUpdated: string;
}

export interface DetectedApplicationField {
  id: string;
  group: ApplyAgentFieldGroup;
  fieldKey: string;
  label: string;
  value: string;
  options?: string[];
  required: boolean;
  status: ApplyAgentFieldStatus;
  sourceNote: string;
  reviewPrompt?: string;
}

export interface DetectedApplicationContext {
  id: string;
  jobId: string;
  companyName: string;
  jobTitle: string;
  location: string;
  websiteDomain: string;
  applicationUrl: string;
  matchPercentage: number;
  applicationFormOpened: boolean;
  universityDropdownOptions: string[];
  verifiedUniversityName: string;
}

export interface ApplyAgentPreferences {
  autofillEnabled: boolean;
  requireConfirmSensitive: boolean;
  autoSaveApprovedAnswers: boolean;
  preferLatestValidatedResume: boolean;
  allowUniversityOtherFallback: boolean;
}

export interface ApplyAgentWorkspaceBundle {
  isIllustrativePreview: boolean;
  scenario: ApplyAgentScenarioId;
  connectionState: "online" | "offline" | "api-error";
  detectedJob: DetectedApplicationContext;
  selectedResumeId: string | null;
  autofillTriggered: boolean;
  fields: DetectedApplicationField[];
  answerLibrary: AnswerLibraryEntry[];
  preferences: ApplyAgentPreferences;
}
