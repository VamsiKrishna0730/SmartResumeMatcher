import type { NotificationCategory } from "@/lib/dashboard/types";
import type { LayoutFocusId, ResumeTypeId } from "@/lib/studio/types";

export type NotificationTimeBucket = "Today" | "Yesterday" | "Last seven days" | "Earlier";

export type DetailedNotificationTopic =
  | "New matching opportunities"
  | "Job recommendations"
  | "Saved job updates"
  | "Job deadline reminders"
  | "Candidate profile updates"
  | "Career Memory updates"
  | "Document processing"
  | "Document verification"
  | "Missing candidate information"
  | "Resume generation"
  | "Resume Roaster findings"
  | "ATS validation updates"
  | "Resume ready"
  | "Application updates"
  | "Application requiring review"
  | "Missing application information"
  | "Resume replacement required"
  | "Follow-up reminders"
  | "Account and security notices";

export type NotificationTabFilter =
  "all" | "unread" | "job" | "resume" | "career" | "application" | "system";

export interface SystemNotification {
  id: string;
  category: NotificationCategory;
  tabGroup: Exclude<NotificationTabFilter, "all" | "unread">;
  topic: DetailedNotificationTopic;
  timeBucket: NotificationTimeBucket;
  title: string;
  message: string;
  relativeTime: string;
  read: boolean;
  priority: "High" | "Normal" | "Low";
  actionLabel?: string;
  actionHref?: string;
  linkedJobId?: string;
  linkedResumeId?: string;
}

export interface NotificationPreferencesState {
  inAppEnabled: boolean;
  emailEnabled: boolean;
  telegramEnabled: boolean;
  browserEnabled: boolean;
  jobMatchAlerts: boolean;
  documentUpdates: boolean;
  resumeUpdates: boolean;
  applicationReminders: boolean;
  systemNotifications: boolean;
  frequency: "Immediate" | "Daily summary" | "Weekly summary";
  quietHoursEnabled: boolean;
  quietHoursRange: string;
  timezone: string;
  minimumMatchThreshold: number;
}

export type AssistantInteractionState =
  | "Idle"
  | "Listening for text input"
  | "Understanding request"
  | "Retrieving Career Memory"
  | "Analyzing job description"
  | "Processing request"
  | "Awaiting candidate confirmation"
  | "Provider switching"
  | "Rate limited"
  | "Temporarily unavailable"
  | "Completed"
  | "Failed";

export type CyclicProviderStatus =
  | "Provider available"
  | "Request queued"
  | "Provider temporarily unavailable"
  | "Quota exhausted"
  | "Provider switching"
  | "Waiting for quota recovery"
  | "Retry scheduled"
  | "Service restored";

export interface CyclicProviderNode {
  order: number;
  name: "OpenRouter" | "Groq AI" | "Cerebras" | "Cloudflare Workers AI";
  status: CyclicProviderStatus;
  summary: string;
}

export interface AssistantChatMessage {
  id: string;
  role: "user" | "assistant" | "system-status";
  text: string;
  timestamp: string;
  isFixtureNotice?: boolean;
}

export interface AssistantConversation {
  id: string;
  title: string;
  pinned: boolean;
  updatedAt: string;
  state: AssistantInteractionState;
  contextJobId: string | null;
  contextResumeId: string | null;
  messages: AssistantChatMessage[];
}

export type SettingsSectionId =
  | "account"
  | "appearance"
  | "job-preferences"
  | "notifications"
  | "resume-preferences"
  | "apply-agent"
  | "answer-library"
  | "career-memory"
  | "connected-sources"
  | "privacy-consent"
  | "security"
  | "data-management"
  | "accessibility";

export interface ConsentRecord {
  id: keyof ConsentToggles;
  label: string;
  purpose: string;
  sharedScope: string;
  explicitRequired: boolean;
}

export interface ConsentToggles {
  careerProcessing: boolean;
  documentProcessing: boolean;
  aiResumeGeneration: boolean;
  externalAiProcessing: boolean;
  externalAtsSubmission: boolean;
  notificationDelivery: boolean;
}

export interface SystemSettingsState {
  preferredLanguage: string;
  timezone: string;
  sidebarCompactDefault: boolean;
  density: "comfortable" | "compact";
  reducedMotion: boolean;
  textScale: "sm" | "md" | "lg";
  highContrastFocus: boolean;
  screenReaderHints: boolean;
  resumePreferences: {
    aiRecommendedStructure: boolean;
    careerTrackMode: "experienced" | "fresher";
    preferredType: ResumeTypeId;
    preferredLayout: LayoutFocusId;
    pageSize: "A4" | "Letter";
    fontFamily: "Inter" | "Plus Jakarta Sans" | "Georgia Serif";
    preferredFormat: "PDF" | "DOCX";
    resumeLanguage: string;
    requireConfirmationBeforeGeneration: boolean;
  };
  consents: ConsentToggles;
  consentHistory: Array<{ id: string; item: string; action: string; timestamp: string }>;
  security: {
    emailVerified: boolean;
    twoFactorEnabled: boolean;
    sessions: Array<{
      id: string;
      device: string;
      location: string;
      current: boolean;
      active: string;
    }>;
    recentActivity: Array<{ id: string; event: string; timestamp: string }>;
  };
}

export interface HelpArticle {
  id: string;
  category: string;
  title: string;
  summary: string;
  steps: string[];
}

export interface HelpFaqItem {
  id: string;
  question: string;
  answer: string;
}

export type SystemScenarioId =
  "active" | "unread-empty" | "assistant-unavailable" | "offline" | "api-error";

export interface SystemWorkspaceBundle {
  isIllustrativePreview: boolean;
  scenario: SystemScenarioId;
  connectionState: "online" | "offline" | "api-error";
  notifications: SystemNotification[];
  notificationPrefs: NotificationPreferencesState;
  conversations: AssistantConversation[];
  providerChain: CyclicProviderNode[];
  settings: SystemSettingsState;
  helpArticles: HelpArticle[];
  faqs: HelpFaqItem[];
}
