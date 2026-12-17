import type {
  AnswerLibraryEntry,
  ApplyAgentScenarioId,
  ApplyAgentWorkspaceBundle,
  DetectedApplicationField,
} from "@/lib/apply-agent/types";

const BASE_ANSWER_LIBRARY: AnswerLibraryEntry[] = [
  {
    id: "ans-1",
    question: "Notice period / Earliest available start date",
    answer: "2 weeks (14 calendar days from offer acceptance)",
    category: "Availability",
    reusePermitted: true,
    sensitiveDeclaration: false,
    confirmedForReuse: true,
    verified: true,
    lastUpdated: "2026-12-14",
  },
  {
    id: "ans-2",
    question: "Preferred work arrangement & relocation readiness",
    answer: "Remote or Hybrid in Bengaluru / Mumbai; open to relocation for key roles.",
    category: "Relocation",
    reusePermitted: true,
    sensitiveDeclaration: false,
    confirmedForReuse: true,
    verified: true,
    lastUpdated: "2026-12-12",
  },
  {
    id: "ans-3",
    question: "Expected base compensation range",
    answer: "Not shared automatically unless requested — INR 24L – 30L annual base.",
    category: "Salary expectations",
    reusePermitted: true,
    sensitiveDeclaration: false,
    confirmedForReuse: true,
    verified: true,
    lastUpdated: "2026-12-10",
  },
  {
    id: "ans-4",
    question: "Are you legally authorized to work in your current country (India)?",
    answer: "Yes — Citizen / unrestricted work authorization.",
    category: "Work authorization",
    reusePermitted: false,
    sensitiveDeclaration: true,
    confirmedForReuse: false,
    verified: true,
    lastUpdated: "2026-12-11",
  },
  {
    id: "ans-5",
    question: "Will you require employer visa sponsorship for international roles?",
    answer: "Requires confirmation per target country jurisdiction.",
    category: "Work authorization",
    reusePermitted: false,
    sensitiveDeclaration: true,
    confirmedForReuse: false,
    verified: false,
    lastUpdated: "2026-12-11",
  },
  {
    id: "ans-6",
    question: "LinkedIn & GitHub portfolio profiles",
    answer: "https://linkedin.com/in/ganesh-rao | https://github.com/ganesh-rao",
    category: "Professional links",
    reusePermitted: true,
    sensitiveDeclaration: false,
    confirmedForReuse: true,
    verified: true,
    lastUpdated: "2026-12-15",
  },
  {
    id: "ans-7",
    question: "Describe a production full-stack workflow you designed end-to-end.",
    answer:
      "Architected a Next.js + FastAPI event workflow backed by PostgreSQL with strict schema validation and zero fabricated telemetry.",
    category: "Custom application questions",
    reusePermitted: true,
    sensitiveDeclaration: false,
    confirmedForReuse: true,
    verified: true,
    lastUpdated: "2026-12-13",
  },
];

function buildBaseFields(scenario: ApplyAgentScenarioId): DetectedApplicationField[] {
  const isIncomplete = scenario === "incomplete-profile";
  const isUnknownUni = scenario === "unknown-university";
  const isMissingTests = scenario === "missing-test-scores";
  const isMissingWorkAuth = scenario === "missing-work-auth";
  const isUnsupported = scenario === "unsupported-fields";

  const uniOptionsExact = ["NIT Karnataka", "IIT Bombay", "BITS Pilani", "Other"];
  const uniOptionsMissing = [
    "Stanford University",
    "MIT",
    "UC Berkeley",
    "Harvard University",
    "Other",
  ];

  const base: DetectedApplicationField[] = [
    {
      id: "fld-first",
      group: "personal",
      fieldKey: "firstName",
      label: "First Name",
      value: "Ganesh",
      required: true,
      status: "Verified",
      sourceNote: "Verified Career Memory",
    },
    {
      id: "fld-last",
      group: "personal",
      fieldKey: "lastName",
      label: "Last Name",
      value: "Rao",
      required: true,
      status: "Verified",
      sourceNote: "Verified Career Memory",
    },
    {
      id: "fld-full",
      group: "personal",
      fieldKey: "fullName",
      label: "Full Legal Name",
      value: "Ganesh Rao",
      required: true,
      status: "Verified",
      sourceNote: "Verified Career Memory",
    },
    {
      id: "fld-email",
      group: "contact",
      fieldKey: "email",
      label: "Email Address",
      value: "ganesh.rao@example.com",
      required: true,
      status: "Verified",
      sourceNote: "Candidate Profile",
    },
    {
      id: "fld-phone",
      group: "contact",
      fieldKey: "phone",
      label: "Phone Number",
      value: isIncomplete ? "" : "+91 98765 43210",
      required: true,
      status: isIncomplete ? "Missing" : "Verified",
      sourceNote: isIncomplete ? "Not yet provided in profile" : "Candidate Profile",
      reviewPrompt: isIncomplete ? "Enter phone number manually or update My Profile." : undefined,
    },
    {
      id: "fld-location",
      group: "contact",
      fieldKey: "location",
      label: "Current Location",
      value: "Bengaluru, India",
      required: true,
      status: "Verified",
      sourceNote: "Candidate Profile",
    },
    {
      id: "fld-linkedin",
      group: "links",
      fieldKey: "linkedinUrl",
      label: "LinkedIn Profile URL",
      value: isIncomplete ? "" : "https://linkedin.com/in/ganesh-rao",
      required: false,
      status: isIncomplete ? "Missing" : "Verified",
      sourceNote: isIncomplete ? "Missing in Career Memory" : "Verified Links",
    },
    {
      id: "fld-github",
      group: "links",
      fieldKey: "githubUrl",
      label: "GitHub / Portfolio URL",
      value: "https://github.com/ganesh-rao",
      required: false,
      status: "Verified",
      sourceNote: "Verified Links",
    },
    {
      id: "fld-university",
      group: "education",
      fieldKey: "schoolDropdown",
      label: "University / School",
      value: isUnknownUni ? "Other" : "NIT Karnataka",
      options: isUnknownUni ? uniOptionsMissing : uniOptionsExact,
      required: true,
      status: isUnknownUni ? "Requires confirmation" : "Verified",
      sourceNote: isUnknownUni
        ? 'Verified institution "NIT Karnataka" unavailable in portal dropdown — selected "Other" safely instead of guessing.'
        : "Matched verified institution from B.Tech record",
      reviewPrompt: isUnknownUni
        ? 'Verify custom university entry ("NIT Karnataka") in secondary field below.'
        : undefined,
    },
    {
      id: "fld-university-custom",
      group: "education",
      fieldKey: "schoolCustomName",
      label: "Actual University Name (Other selected)",
      value: isUnknownUni ? "NIT Karnataka (Verified Record)" : "NIT Karnataka",
      required: isUnknownUni,
      status: isUnknownUni ? "Requires confirmation" : "Verified",
      sourceNote: "Education transcript record",
      reviewPrompt: isUnknownUni
        ? "Confirm custom institution text matches official transcript."
        : undefined,
    },
    {
      id: "fld-degree",
      group: "education",
      fieldKey: "degree",
      label: "Degree",
      value: "Bachelor's Degree (B.Tech CSE)",
      options: ["Associate's Degree", "Bachelor's Degree (B.Tech CSE)", "Master's Degree", "Other"],
      required: true,
      status: "Verified",
      sourceNote: "Verified Education Record",
    },
    {
      id: "fld-company",
      group: "experience",
      fieldKey: "previousCompany",
      label: "Previous / Current Company",
      value: "Vertex Systems",
      required: true,
      status: "Verified",
      sourceNote: "Verified Employment Record",
    },
    {
      id: "fld-role",
      group: "experience",
      fieldKey: "previousTitle",
      label: "Previous / Current Job Title",
      value: "Full-Stack Software Engineer",
      required: true,
      status: "Verified",
      sourceNote: "Verified Employment Record",
    },
    {
      id: "fld-dates",
      group: "experience",
      fieldKey: "employmentDates",
      label: "Employment Dates & Tenure",
      value: "2023-01 – Present (2+ yrs non-overlapping)",
      required: true,
      status: "Verified",
      sourceNote: "Calculated cleanly without double-counting",
    },
    {
      id: "fld-skills",
      group: "skills",
      fieldKey: "skillsList",
      label: "Verified Core Technical Skills",
      value: "TypeScript, React, Next.js, Python, FastAPI, PostgreSQL",
      required: true,
      status: "Verified",
      sourceNote: "Career Memory (verified & doc-supported)",
    },
    {
      id: "fld-pref",
      group: "preferences",
      fieldKey: "workArrangement",
      label: "Work Mode & Notice Period",
      value: "Remote / Hybrid • 2 weeks notice",
      required: true,
      status: "Verified",
      sourceNote: "Job Preferences",
    },
    {
      id: "fld-work-auth",
      group: "work-authorization",
      fieldKey: "workAuthorized",
      label: "Legally authorized to work in hiring country?",
      value: isMissingWorkAuth ? "" : "Yes (Requires explicit candidate review)",
      options: ["Yes", "No", "Require sponsorship"],
      required: true,
      status: isMissingWorkAuth ? "Missing" : "Requires confirmation",
      sourceNote: "Sensitive declaration — never auto-submitted without confirmation",
      reviewPrompt: "Confirm work authorization accuracy before final portal review.",
    },
    {
      id: "fld-sat-act",
      group: "questions",
      fieldKey: "testScoreSatAct",
      label: "SAT / ACT Standardized Score (if applicable)",
      value: "",
      required: false,
      status: isMissingTests ? "Missing" : "Missing",
      sourceNote: "Unavailable in Career Memory — left blank (never invented)",
      reviewPrompt: "Enter actual score if taken, or leave blank if not applicable.",
    },
    {
      id: "fld-resume",
      group: "resume",
      fieldKey: "resumeAttachment",
      label: "Resume Attachment",
      value:
        scenario === "locked-resume"
          ? "LOCKED — Draft below 80% external ATS threshold"
          : "Aurora_Cloud_FullStack_v3 (Validated >= 80%)",
      required: true,
      status: scenario === "locked-resume" ? "Missing" : "Verified",
      sourceNote:
        scenario === "locked-resume"
          ? "Blocked by strict external ATS >= 80% release gate"
          : "All required external ATS providers passed >= 80%",
      reviewPrompt:
        scenario === "locked-resume"
          ? "Switch to an eligible validated version or complete ATS validation first."
          : undefined,
    },
  ];

  if (isUnsupported) {
    base.push({
      id: "fld-captcha-widget",
      group: "questions",
      fieldKey: "unsupportedCustomWidget",
      label: "Interactive Canvas Portfolio Sketch / Anti-Bot Check",
      value: "",
      required: false,
      status: "Unsupported",
      sourceNote: "Unsupported custom widget — requires manual candidate input cleanly",
      reviewPrompt: "Complete unsupported custom portal elements directly in the application tab.",
    });
  }

  return base;
}

import type { StudioResumeRecord } from "@/lib/studio/types";

export function getDevelopmentApplyAgentExtraResume(): StudioResumeRecord {
  return {
    id: "res-platform-v2-eligible",
    title: "Platform_Systems_Backend_v2",
    targetJobId: "job-kinetix-fresher",
    targetCompany: "Kinetix Labs",
    targetRole: "Associate Software Engineer",
    resumeType: "experienced",
    layoutFocus: "skills",
    createdAt: "2026-12-10",
    updatedAt: "2026-12-14",
    currentVersion: "v2",
    validationStatus: "Ready to download",
    candidateAccepted: true,
    candidateConsentGiven: true,
    requiredFactsComplete: true,
    factualVerificationPassed: true,
    formattingVerificationPassed: true,
    unresolvedPlaceholders: [],
    hasReleaseBlockingRoasterIssue: false,
    requiredProviderIds: ["ats-1", "ats-2", "ats-3"],
    atsResults: [
      {
        providerId: "ats-1",
        providerLabel: "External ATS Provider 1",
        configured: true,
        availability: "Available",
        submissionStatus: "Completed",
        status: "Passed",
        score: 86,
        minRequiredScore: 80,
        lastChecked: "2026-12-14",
        attemptCount: 1,
        resumeVersion: "v2",
        targetJobId: "job-kinetix-fresher",
        failureReason: null,
        retryStatus: null,
      },
      {
        providerId: "ats-2",
        providerLabel: "External ATS Provider 2",
        configured: true,
        availability: "Available",
        submissionStatus: "Completed",
        status: "Passed",
        score: 84,
        minRequiredScore: 80,
        lastChecked: "2026-12-14",
        attemptCount: 1,
        resumeVersion: "v2",
        targetJobId: "job-kinetix-fresher",
        failureReason: null,
        retryStatus: null,
      },
      {
        providerId: "ats-3",
        providerLabel: "External ATS Provider 3",
        configured: true,
        availability: "Available",
        submissionStatus: "Completed",
        status: "Passed",
        score: 88,
        minRequiredScore: 80,
        lastChecked: "2026-12-14",
        attemptCount: 1,
        resumeVersion: "v2",
        targetJobId: "job-kinetix-fresher",
        failureReason: null,
        retryStatus: null,
      },
    ],
    roasterFindings: [],
    missingInfoRequests: [],
    generationSteps: [],
    versions: [],
    releasedContent: {
      candidateName: "Ganesh Rao",
      contactLine: "Bengaluru, India • ganesh.rao@example.com",
      summary: "Software engineer focused on Python, FastAPI, PostgreSQL, and TypeScript systems.",
      pageFormat: "A4",
      sections: [
        { id: "sec-1", title: "Core Stack", items: ["TypeScript, Python, FastAPI, PostgreSQL"] },
      ],
    },
  };
}

export function getDevelopmentApplyAgentBundle(
  scenario: ApplyAgentScenarioId = "complete-profile"
): ApplyAgentWorkspaceBundle {
  return {
    isIllustrativePreview: true,
    scenario,
    connectionState: "online",
    detectedJob: {
      id: "apply-ctx-aurora",
      jobId:
        scenario === "locked-resume"
          ? "job-linear-labs"
          : scenario === "multiple-eligible-resumes"
            ? "job-kinetix-fresher"
            : "job-vercel-cloud",
      companyName: scenario === "locked-resume" ? "Linear Labs" : "Aurora Cloud AI",
      jobTitle:
        scenario === "locked-resume" ? "Principal Product Engineer" : "Senior Full-Stack Engineer",
      location: "Bengaluru, India • Remote / Hybrid",
      websiteDomain:
        scenario === "unknown-university"
          ? "careers.nimbuscloud.example"
          : "careers.auroracloud.example",
      applicationUrl: "https://careers.auroracloud.example/apply/senior-fullstack",
      matchPercentage: scenario === "locked-resume" ? 94 : 91,
      applicationFormOpened: true,
      universityDropdownOptions:
        scenario === "unknown-university"
          ? ["Stanford University", "MIT", "UC Berkeley", "Harvard University", "Other"]
          : ["NIT Karnataka", "IIT Bombay", "BITS Pilani", "Other"],
      verifiedUniversityName: "NIT Karnataka",
    },
    selectedResumeId: scenario === "locked-resume" ? "res-linear-v2" : "res-aurora-v3",
    autofillTriggered: false,
    fields: buildBaseFields(scenario),
    answerLibrary: BASE_ANSWER_LIBRARY.map((a) => ({ ...a })),
    preferences: {
      autofillEnabled: true,
      requireConfirmSensitive: true,
      autoSaveApprovedAnswers: false,
      preferLatestValidatedResume: true,
      allowUniversityOtherFallback: true,
    },
  };
}
