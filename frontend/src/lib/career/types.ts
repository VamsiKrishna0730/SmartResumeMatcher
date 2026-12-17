import type { DashboardData } from "@/lib/dashboard/types";

export type CareerScenarioId =
  | "active"
  | "new-candidate"
  | "fresher"
  | "incomplete-profile"
  | "empty-memory"
  | "no-documents"
  | "offline"
  | "api-error";

export type CandidateTrack = "fresher" | "experienced";

export interface ProfilePersonalInfo {
  firstName: string;
  lastName: string;
  preferredName: string;
  email: string;
  phone: string;
  country: string;
  stateProvince: string;
  city: string;
  postalCode: string;
  headline: string;
  summary: string;
  languages: string[];
  workAuthorization: string;
}

export interface EducationRecord {
  id: string;
  institution: string;
  university: string;
  degree: string;
  specialization: string;
  startDate: string;
  endDate: string;
  currentlyStudying: boolean;
  gradeOrGpa: string;
  location: string;
  coursework: string[];
  supportingDocumentId: string | null;
}

export type EmploymentTypeOption =
  "Full-time" | "Part-time" | "Contract" | "Internship" | "Freelance" | "Volunteer";

export interface ExperienceRecord {
  id: string;
  employmentType: EmploymentTypeOption;
  companyName: string;
  jobTitle: string;
  location: string;
  startDate: string;
  endDate: string;
  currentlyWorking: boolean;
  responsibilities: string[];
  achievements: string[];
  technologies: string[];
  supportingDocumentId: string | null;
}

export const SKILL_CATEGORIES = [
  "Programming languages",
  "Frameworks",
  "Databases",
  "Cloud platforms",
  "DevOps",
  "AI and machine learning",
  "Data engineering",
  "Testing tools",
  "Other technical skills",
  "Soft skills",
] as const;

export type SkillCategory = (typeof SKILL_CATEGORIES)[number];
export type SkillProficiency = "Beginner" | "Intermediate" | "Advanced" | "Expert";

export interface SkillRecord {
  id: string;
  name: string;
  category: SkillCategory;
  proficiency: SkillProficiency;
  experienceDuration: string;
  evidenceSource: string;
  supportingDocumentId: string | null;
  verificationStatus: MemoryVerificationStatus;
}

export type ProjectClassification = "Academic" | "Personal" | "Professional";

export interface ProjectRecord {
  id: string;
  title: string;
  classification: ProjectClassification;
  description: string;
  role: string;
  startDate: string;
  endDate: string;
  technologies: string[];
  responsibilities: string[];
  outcomes: string[];
  githubUrl: string;
  liveDemoUrl: string;
  supportingDocumentId: string | null;
}

export interface CertificationRecord {
  id: string;
  name: string;
  issuingOrganization: string;
  issueDate: string;
  expirationDate: string;
  credentialId: string;
  verificationUrl: string;
  associatedDocumentId: string | null;
}

export interface AchievementRecord {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
  associatedDocumentId: string | null;
}

export interface JobPreferences {
  preferredRoles: string[];
  preferredIndustries: string[];
  preferredCountries: string[];
  preferredCities: string[];
  workArrangements: Array<"Remote" | "Hybrid" | "On-site">;
  employmentTypes: Array<"Full-time" | "Part-time" | "Contract" | "Internship">;
  salaryMin: string;
  salaryMax: string;
  currency: string;
  salaryFrequency: "Annual" | "Monthly";
  noticePeriod: string;
  relocationPreference: "Open to relocate" | "Local only" | "Remote preferred";
  workAuthorization: string;
}

export interface ProfessionalLinks {
  linkedin: string;
  github: string;
  portfolio: string;
  website: string;
  additionalLinks: Array<{ id: string; label: string; url: string }>;
}

export interface CandidateProfileData {
  track: CandidateTrack;
  personal: ProfilePersonalInfo;
  education: EducationRecord[];
  experience: ExperienceRecord[];
  skills: SkillRecord[];
  projects: ProjectRecord[];
  certifications: CertificationRecord[];
  achievements: AchievementRecord[];
  preferences: JobPreferences;
  links: ProfessionalLinks;
}

export type MemoryCategory =
  | "personal"
  | "education"
  | "experience"
  | "skills"
  | "projects"
  | "certifications"
  | "achievements"
  | "documents"
  | "preferences";

export type MemoryVerificationStatus =
  | "Candidate entered"
  | "Extracted"
  | "Awaiting confirmation"
  | "Candidate confirmed"
  | "Document supported"
  | "Conflict detected"
  | "Rejected"
  | "Synchronization pending";

export type MemorySourceType =
  | "Candidate entered"
  | "Resume extracted"
  | "Certificate extracted"
  | "Education document"
  | "Experience document"
  | "Other supporting document";

export interface CareerMemoryRecord {
  id: string;
  category: MemoryCategory;
  title: string;
  content: string;
  sourceType: MemorySourceType;
  associatedDocumentId: string | null;
  confirmationStatus: MemoryVerificationStatus;
  lastUpdated: string;
  profileSection: string;
}

export interface MemoryConflict {
  id: string;
  category: MemoryCategory;
  fieldLabel: string;
  existingValue: string;
  existingSource: string;
  extractedValue: string;
  extractedSource: string;
  associatedDocumentId: string;
  resolution:
    "unresolved" | "kept_existing" | "accepted_extracted" | "edited_manually" | "review_later";
  resolvedValue?: string;
}

export const DOCUMENT_CATEGORIES = [
  "Existing resume",
  "Education certificate",
  "Academic transcript",
  "Experience letter",
  "Internship certificate",
  "Professional certification",
  "Project document",
  "Achievement document",
  "Other career document",
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];

export type DocumentProcessingStatus =
  | "Selected"
  | "Awaiting upload"
  | "Uploaded"
  | "Extracting text"
  | "OCR processing"
  | "Structured information extraction"
  | "Awaiting candidate confirmation"
  | "Confirmed"
  | "Career memory synchronization"
  | "Failed";

export interface ExtractedFieldReview {
  id: string;
  fieldLabel: string;
  value: string;
  targetCategory: MemoryCategory;
  status: "pending" | "confirmed" | "corrected" | "rejected";
  hasConflict?: boolean;
  conflictId?: string;
}

export interface CareerDocumentRecord {
  id: string;
  fileName: string;
  category: DocumentCategory;
  fileType: "PDF" | "DOCX" | "PNG" | "JPG" | "JPEG";
  fileSizeBytes: number;
  fileSizeLabel: string;
  dateAdded: string;
  dateSortValue: number;
  processingStatus: DocumentProcessingStatus;
  verificationStatus: MemoryVerificationStatus;
  failureReason?: string;
  isTemporarySelection?: boolean;
  objectUrl?: string;
  previewUnavailableReason?: string;
  previewLines: string[];
  extractedFields: ExtractedFieldReview[];
  relatedMemoryIds: string[];
}

export interface CareerWorkspaceBundle {
  isIllustrativePreview: boolean;
  scenario: CareerScenarioId;
  connectionState: "online" | "offline" | "api-error";
  lastMemorySync: string;
  profile: CandidateProfileData;
  memoryRecords: CareerMemoryRecord[];
  conflicts: MemoryConflict[];
  documents: CareerDocumentRecord[];
  shellSummary: DashboardData;
}
