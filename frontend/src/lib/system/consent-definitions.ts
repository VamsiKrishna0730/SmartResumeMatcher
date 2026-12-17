import type { ConsentRecord } from "@/lib/system/types";

export const CONSENT_DEFINITIONS: ConsentRecord[] = [
  {
    id: "careerProcessing",
    label: "Career Information Processing",
    purpose: "Structure your profile details, education, and projects into Career Memory.",
    sharedScope: "Internal MINI workspace storage only.",
    explicitRequired: false,
  },
  {
    id: "documentProcessing",
    label: "Document Extraction & OCR Processing",
    purpose: "Parse uploaded resumes, certificates, and transcripts for candidate verification.",
    sharedScope: "Processed cleanly within authorized document workers when connected.",
    explicitRequired: false,
  },
  {
    id: "aiResumeGeneration",
    label: "AI-Assisted Resume Tailoring",
    purpose: "Draft tailored one-page resumes from verified Career Memory after job approval.",
    sharedScope: "Verified candidate facts & selected JD only.",
    explicitRequired: true,
  },
  {
    id: "externalAiProcessing",
    label: "External AI Provider Routing",
    purpose:
      "Route structured generation requests through configured providers (OpenRouter, Groq, Cerebras, Cloudflare).",
    sharedScope: "Sanitized resume structure without credentials or unrelated personal files.",
    explicitRequired: true,
  },
  {
    id: "externalAtsSubmission",
    label: "External ATS Validation Submissions",
    purpose:
      "Submit generated resume versions to required external ATS checker providers (>= 80% rule).",
    sharedScope: "Submitted only upon explicit candidate consent per resume version.",
    explicitRequired: true,
  },
  {
    id: "notificationDelivery",
    label: "Notification Channel Delivery",
    purpose: "Deliver opted-in job match, resume validation, and follow-up alerts.",
    sharedScope: "Selected channel identifiers once configured.",
    explicitRequired: false,
  },
];
