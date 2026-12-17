import type {
  GenerationStepRecord,
  StudioResumeRecord,
  StudioScenarioId,
  StudioWorkspaceBundle,
} from "@/lib/studio/types";

function buildWorkflowSteps(
  completedUpTo: number,
  activeOrder?: number,
  activeStatus: GenerationStepRecord["status"] = "Running",
  activeDetail?: string
): GenerationStepRecord[] {
  const labels = [
    "Reading job requirements",
    "Retrieving Career Memory",
    "Verifying candidate information",
    "Selecting resume structure",
    "Generating personalized content",
    "Running Resume Roaster",
    "Identifying weaknesses",
    "Improving resume content",
    "Rechecking factual accuracy",
    "Optimizing one-page formatting",
    "Checking external ATS platforms",
    "Preparing validated resume",
  ];

  return labels.map((label, idx) => {
    const order = idx + 1;
    if (order <= completedUpTo) {
      return {
        order,
        label,
        status: "Completed",
        detail: "Verified in illustrative pipeline fixture.",
      };
    }
    if (activeOrder === order) {
      return {
        order,
        label,
        status: activeStatus,
        detail: activeDetail ?? "Current illustrative stage (backend pipeline pending).",
      };
    }
    return {
      order,
      label,
      status: "Pending",
      detail: "Awaiting prior pipeline verification steps.",
    };
  });
}

const VALIDATED_V3_RESUME: StudioResumeRecord = {
  id: "res-aurora-v3",
  title: "Aurora_Cloud_FullStack_v3",
  targetJobId: "job-vercel-cloud",
  targetCompany: "Aurora Cloud AI",
  targetRole: "Senior Full-Stack Engineer",
  resumeType: "experienced",
  layoutFocus: "experience",
  createdAt: "2026-12-08",
  updatedAt: "2026-12-11",
  currentVersion: "v3",
  validationStatus: "Ready to download",
  candidateAccepted: true,
  candidateConsentGiven: true,
  requiredFactsComplete: true,
  factualVerificationPassed: true,
  formattingVerificationPassed: true,
  unresolvedPlaceholders: [],
  hasReleaseBlockingRoasterIssue: false,
  requiredProviderIds: ["ats-provider-a", "ats-provider-b", "ats-provider-c"],
  atsResults: [
    {
      providerId: "ats-provider-a",
      providerLabel: "External ATS Provider 1 (Configured during integration)",
      configured: true,
      availability: "Available",
      submissionStatus: "Completed",
      status: "Passed",
      score: 89,
      minRequiredScore: 80,
      lastChecked: "2026-12-11 08:42",
      attemptCount: 1,
      resumeVersion: "v3",
      targetJobId: "job-vercel-cloud",
      failureReason: null,
      retryStatus: null,
    },
    {
      providerId: "ats-provider-b",
      providerLabel: "External ATS Provider 2 (Configured during integration)",
      configured: true,
      availability: "Available",
      submissionStatus: "Completed",
      status: "Passed",
      score: 86,
      minRequiredScore: 80,
      lastChecked: "2026-12-11 08:44",
      attemptCount: 1,
      resumeVersion: "v3",
      targetJobId: "job-vercel-cloud",
      failureReason: null,
      retryStatus: null,
    },
    {
      providerId: "ats-provider-c",
      providerLabel: "External ATS Provider 3 (Configured during integration)",
      configured: true,
      availability: "Available",
      submissionStatus: "Completed",
      status: "Passed",
      score: 91,
      minRequiredScore: 80,
      lastChecked: "2026-12-11 08:45",
      attemptCount: 1,
      resumeVersion: "v3",
      targetJobId: "job-vercel-cloud",
      failureReason: null,
      retryStatus: null,
    },
  ],
  roasterFindings: [
    {
      id: "rf-aurora-1",
      category: "Google XYZ formula usage",
      severity: "Suggestion",
      section: "Professional Experience",
      problemDescription:
        "One CloudScale Systems bullet uses qualitative outcome instead of benchmarked latency.",
      recommendedCorrection:
        "Retained verified qualitative outcome to avoid inventing unconfirmed latency metrics.",
      candidateEvidenceRequirement: "Optional system telemetry benchmark log",
      resolutionStatus: "resolved",
      requiresCandidateConfirmation: false,
    },
  ],
  missingInfoRequests: [],
  generationSteps: buildWorkflowSteps(12),
  versions: [
    {
      versionNumber: "v3",
      createdAt: "2026-12-11 08:45",
      targetJobId: "job-vercel-cloud",
      targetRole: "Senior Full-Stack Engineer",
      targetCompany: "Aurora Cloud AI",
      modificationReason: "Tightened one-page spacing and keyword alignment",
      validationStatus: "Ready to download",
      previousVersionRef: "v2",
      candidateApprovalStatus: "Approved",
      externalValidationSummary: "Fixture demonstration: All 3 providers >= 80% (89%, 86%, 91%)",
      releasedContent: {
        candidateName: "Ganesh Rao",
        contactLine:
          "Bengaluru, India • ganesh.rao@example.com • github.com/ganeshrao • linkedin.com/in/ganeshrao",
        summary:
          "Senior Full-Stack Engineer specializing in TypeScript, Next.js App Router, Python FastAPI, PostgreSQL, and structured document intelligence workflows.",
        pageFormat: "A4",
        sections: [
          {
            id: "sec-skills",
            title: "Core Technical Skills",
            items: [
              "Languages: TypeScript, Python, SQL • Frameworks: Next.js, React, FastAPI, Tailwind CSS • Tools: PostgreSQL, Docker, Pytest, CI/CD",
            ],
          },
          {
            id: "sec-exp",
            title: "Professional Experience",
            items: [
              "Senior Full-Stack Engineer — CloudScale Systems (2023-02 – Present, Bengaluru): Architected Next.js App Router workspaces and FastAPI REST services for document review pipelines; designed PostgreSQL schemas and automated regression verification suites.",
              "Software Engineer — FinEdge Labs (2021-07 – 2023-01, Bengaluru): Built accessible React component libraries with TypeScript and Tailwind CSS, shipping containerized CI/CD delivery workflows.",
              "Software Engineering Intern — DataPulse AI (2020-05 – 2020-07, Remote): Implemented Python ingestion utilities and SQL validation checks with Pytest.",
            ],
          },
          {
            id: "sec-proj",
            title: "Relevant Projects",
            items: [
              "Semantic Career Knowledge Workspace (Lead Architect): Built unified Next.js & FastAPI career intelligence architecture prioritizing verified provenance.",
            ],
          },
          {
            id: "sec-edu",
            title: "Education & Certifications",
            items: [
              "B.Tech in Computer Science and Engineering — NIT Karnataka (2017 – 2021, 8.9 / 10 CGPA)",
              "AWS Certified Solutions Architect – Associate (Credential AWS-ASA-901824)",
            ],
          },
        ],
      },
    },
    {
      versionNumber: "v2",
      createdAt: "2026-12-09 16:10",
      targetJobId: "job-vercel-cloud",
      targetRole: "Senior Full-Stack Engineer",
      targetCompany: "Aurora Cloud AI",
      modificationReason: "Initial AI draft prior to one-page compression",
      validationStatus: "Validation failed",
      previousVersionRef: "v1",
      candidateApprovalStatus: "Approved",
      externalValidationSummary: "Provider 2 below 80% threshold (76%)",
      releasedContent: null,
    },
  ],
  releasedContent: {
    candidateName: "Ganesh Rao",
    contactLine:
      "Bengaluru, India • ganesh.rao@example.com • github.com/ganeshrao • linkedin.com/in/ganeshrao",
    summary:
      "Senior Full-Stack Engineer specializing in TypeScript, Next.js App Router, Python FastAPI, PostgreSQL, and structured document intelligence workflows.",
    pageFormat: "A4",
    sections: [
      {
        id: "sec-skills",
        title: "Core Technical Skills",
        items: [
          "Languages: TypeScript, Python, SQL • Frameworks: Next.js, React, FastAPI, Tailwind CSS • Tools: PostgreSQL, Docker, Pytest, CI/CD",
        ],
      },
      {
        id: "sec-exp",
        title: "Professional Experience",
        items: [
          "Senior Full-Stack Engineer — CloudScale Systems (2023-02 – Present, Bengaluru): Architected Next.js App Router workspaces and FastAPI REST services for document review pipelines; designed PostgreSQL schemas and automated regression verification suites.",
          "Software Engineer — FinEdge Labs (2021-07 – 2023-01, Bengaluru): Built accessible React component libraries with TypeScript and Tailwind CSS, shipping containerized CI/CD delivery workflows.",
          "Software Engineering Intern — DataPulse AI (2020-05 – 2020-07, Remote): Implemented Python ingestion utilities and SQL validation checks with Pytest.",
        ],
      },
      {
        id: "sec-proj",
        title: "Relevant Projects",
        items: [
          "Semantic Career Knowledge Workspace (Lead Architect): Built unified Next.js & FastAPI career intelligence architecture prioritizing verified provenance.",
        ],
      },
      {
        id: "sec-edu",
        title: "Education & Certifications",
        items: [
          "B.Tech in Computer Science and Engineering — NIT Karnataka (2017 – 2021, 8.9 / 10 CGPA)",
          "AWS Certified Solutions Architect – Associate (Credential AWS-ASA-901824)",
        ],
      },
    ],
  },
};

const LOCKED_V2_RESUME: StudioResumeRecord = {
  id: "res-linear-v2",
  title: "Principal_Product_Engineer_v2",
  targetJobId: "job-linear-labs",
  targetCompany: "Linear Labs",
  targetRole: "Principal Product Engineer",
  resumeType: "job-specific",
  layoutFocus: "balanced",
  createdAt: "2026-12-15",
  updatedAt: "18m ago",
  currentVersion: "v2",
  validationStatus: "Awaiting external validation",
  candidateAccepted: true,
  candidateConsentGiven: false,
  requiredFactsComplete: false,
  factualVerificationPassed: true,
  formattingVerificationPassed: true,
  unresolvedPlaceholders: ["[PROJECT_OUTCOME_REQUIRED]"],
  hasReleaseBlockingRoasterIssue: true,
  requiredProviderIds: ["ats-provider-a", "ats-provider-b", "ats-provider-c"],
  atsResults: [
    {
      providerId: "ats-provider-a",
      providerLabel: "External ATS Provider 1 (Awaiting integration)",
      configured: false,
      availability: "Awaiting URL Configuration",
      submissionStatus: "Not submitted",
      status: "Awaiting configuration",
      score: null,
      minRequiredScore: 80,
      lastChecked: "Not checked",
      attemptCount: 0,
      resumeVersion: "v2",
      targetJobId: "job-linear-labs",
      failureReason:
        "External ATS endpoint URLs will be supplied during ATS integration milestone.",
      retryStatus: null,
    },
    {
      providerId: "ats-provider-b",
      providerLabel: "External ATS Provider 2 (Awaiting integration)",
      configured: false,
      availability: "Awaiting URL Configuration",
      submissionStatus: "Not submitted",
      status: "Awaiting candidate consent",
      score: null,
      minRequiredScore: 80,
      lastChecked: "Not checked",
      attemptCount: 0,
      resumeVersion: "v2",
      targetJobId: "job-linear-labs",
      failureReason: "Candidate external submission consent required alongside provider config.",
      retryStatus: null,
    },
    {
      providerId: "ats-provider-c",
      providerLabel: "External ATS Provider 3 (Unavailable Example)",
      configured: true,
      availability: "Temporarily Unavailable",
      submissionStatus: "Deferred",
      status: "Provider unavailable",
      score: null,
      minRequiredScore: 80,
      lastChecked: "2026-12-15 10:20",
      attemptCount: 1,
      resumeVersion: "v2",
      targetJobId: "job-linear-labs",
      failureReason: "Temporary upstream timeout — controlled retry scheduled without fake pass.",
      retryStatus: "Cooldown active (15 min)",
    },
  ],
  roasterFindings: [
    {
      id: "rf-linear-1",
      category: "Google XYZ formula usage",
      severity: "Critical",
      section: "Relevant Projects",
      problemDescription:
        "Lead project description lacks a candidate-confirmed measurable outcome [PROJECT_OUTCOME_REQUIRED].",
      recommendedCorrection:
        "Supply a verified adoption, latency, or completion outcome without inventing percentages.",
      candidateEvidenceRequirement: "Confirmed project metric or verified qualitative impact",
      resolutionStatus: "open",
      requiresCandidateConfirmation: true,
    },
    {
      id: "rf-linear-2",
      category: "Keyword coverage",
      severity: "High",
      section: "Core Technical Skills",
      problemDescription: "Target JD mentions Kubernetes workflow awareness; missing from skills.",
      recommendedCorrection:
        "Only include Kubernetes if candidate verifies production or lab experience in My Profile.",
      candidateEvidenceRequirement: "Verified project or certification evidence",
      resolutionStatus: "queued-for-improver",
      requiresCandidateConfirmation: true,
    },
    {
      id: "rf-linear-3",
      category: "Weak action verbs",
      severity: "Medium",
      section: "Professional Experience",
      problemDescription: "Internal bullet draft flagged for passive phrasing during Roaster pass.",
      recommendedCorrection:
        "Improver queue scheduled to strengthen active technical verb while keeping original fact.",
      candidateEvidenceRequirement: "Existing Career Memory role record",
      resolutionStatus: "queued-for-improver",
      requiresCandidateConfirmation: false,
    },
  ],
  missingInfoRequests: [
    {
      id: "mi-linear-1",
      category: "project-outcome",
      placeholderToken: "[PROJECT_OUTCOME_REQUIRED]",
      question:
        "What verified outcome or milestone did Semantic Career Knowledge Workspace deliver?",
      targetSection: "Relevant Projects",
      profileSectionHref: "/profile?section=projects",
      status: "pending",
    },
    {
      id: "mi-linear-2",
      category: "measurable-achievement",
      placeholderToken: "[METRIC_CONFIRMATION_REQUIRED]",
      question:
        "Confirm whether you have a verified benchmark metric for FinEdge UI library adoption, or mark unavailable to use qualitative phrasing.",
      targetSection: "Professional Experience",
      profileSectionHref: "/profile?section=experience",
      status: "pending",
    },
  ],
  generationSteps: buildWorkflowSteps(
    5,
    6,
    "Awaiting candidate input",
    "Resume Roaster flagged missing project outcome before external validation."
  ),
  versions: [
    {
      versionNumber: "v2",
      createdAt: "2026-12-15 10:22",
      targetJobId: "job-linear-labs",
      targetRole: "Principal Product Engineer",
      targetCompany: "Linear Labs",
      modificationReason: "Added Linear Labs role requirements alignment",
      validationStatus: "Awaiting external validation",
      previousVersionRef: "v1",
      candidateApprovalStatus: "Approved",
      externalValidationSummary: null,
      releasedContent: null,
    },
  ],
  releasedContent: null,
};

const REVALIDATION_RESUME: StudioResumeRecord = {
  id: "res-metric-v2",
  title: "MetricFlow_Staff_Frontend",
  targetJobId: "job-veridian-contract",
  targetCompany: "MetricFlow Analytics",
  targetRole: "Staff Frontend Engineer",
  resumeType: "experienced",
  layoutFocus: "skills",
  createdAt: "2026-12-01",
  updatedAt: "1h ago",
  currentVersion: "v2",
  validationStatus: "Improving",
  candidateAccepted: true,
  candidateConsentGiven: true,
  requiredFactsComplete: true,
  factualVerificationPassed: true,
  formattingVerificationPassed: true,
  unresolvedPlaceholders: [],
  hasReleaseBlockingRoasterIssue: true,
  requiredProviderIds: ["ats-provider-a", "ats-provider-b", "ats-provider-c"],
  atsResults: [
    {
      providerId: "ats-provider-a",
      providerLabel: "External ATS Provider 1 (Configured during integration)",
      configured: true,
      availability: "Available",
      submissionStatus: "Completed",
      status: "Passed",
      score: 84,
      minRequiredScore: 80,
      lastChecked: "2026-12-15 09:00",
      attemptCount: 1,
      resumeVersion: "v2",
      targetJobId: "job-veridian-contract",
      failureReason: null,
      retryStatus: null,
    },
    {
      providerId: "ats-provider-b",
      providerLabel: "External ATS Provider 2 (Configured during integration)",
      configured: true,
      availability: "Available",
      submissionStatus: "Completed",
      status: "Below threshold",
      score: 74,
      minRequiredScore: 80,
      lastChecked: "2026-12-15 09:02",
      attemptCount: 1,
      resumeVersion: "v2",
      targetJobId: "job-veridian-contract",
      failureReason:
        "Below mandatory 80% threshold — sent back to Resume Roaster for v3 iteration.",
      retryStatus: "Revalidation required on v3",
    },
    {
      providerId: "ats-provider-c",
      providerLabel: "External ATS Provider 3 (Configured during integration)",
      configured: true,
      availability: "Available",
      submissionStatus: "Completed",
      status: "Passed",
      score: 88,
      minRequiredScore: 80,
      lastChecked: "2026-12-15 09:03",
      attemptCount: 1,
      resumeVersion: "v2",
      targetJobId: "job-veridian-contract",
      failureReason: null,
      retryStatus: null,
    },
  ],
  roasterFindings: [
    {
      id: "rf-metric-1",
      category: "ATS compatibility",
      severity: "High",
      section: "Core Technical Skills",
      problemDescription:
        "Provider 2 flagged design token & WCAG accessibility phrasing mismatch on v2.",
      recommendedCorrection:
        "Highlight verified Tailwind CSS & Radix accessibility implementation facts in summary.",
      candidateEvidenceRequirement: "Verified FinEdge Labs UI library experience",
      resolutionStatus: "queued-for-improver",
      requiresCandidateConfirmation: false,
    },
  ],
  missingInfoRequests: [],
  generationSteps: buildWorkflowSteps(
    7,
    8,
    "Running",
    "AI Resume Improver queued to refine v2 based on Provider 2 feedback before v3 revalidation."
  ),
  versions: [
    {
      versionNumber: "v2",
      createdAt: "2026-12-15 09:00",
      targetJobId: "job-veridian-contract",
      targetRole: "Staff Frontend Engineer",
      targetCompany: "MetricFlow Analytics",
      modificationReason: "Added latest TypeScript portfolio highlights",
      validationStatus: "Improving",
      previousVersionRef: "v1",
      candidateApprovalStatus: "Approved",
      externalValidationSummary: "Blocked: Provider 2 scored 74% (< 80%)",
      releasedContent: null,
    },
    {
      versionNumber: "v1",
      createdAt: "2026-12-03 12:30",
      targetJobId: "job-veridian-contract",
      targetRole: "Staff Frontend Engineer",
      targetCompany: "MetricFlow Analytics",
      modificationReason: "Initial validated baseline",
      validationStatus: "Ready to download",
      previousVersionRef: null,
      candidateApprovalStatus: "Approved",
      externalValidationSummary: "Previous validated version (91% on v1; preserved independently)",
      releasedContent: {
        candidateName: "Ganesh Rao",
        contactLine:
          "Bengaluru, India • ganesh.rao@example.com • github.com/ganeshrao • linkedin.com/in/ganeshrao",
        summary:
          "Frontend Systems Engineer experienced in accessible Next.js design systems, design tokens, and responsive analytics UI.",
        pageFormat: "Letter",
        sections: [
          {
            id: "sec-skills",
            title: "Core Technical Skills",
            items: ["TypeScript, React, Next.js, Tailwind CSS, Accessibility (WCAG 2.2 AA)"],
          },
          {
            id: "sec-exp",
            title: "Professional Experience",
            items: [
              "Senior Full-Stack Engineer — CloudScale Systems (2023-02 – Present): Built multi-theme design token architectures in Next.js & Tailwind CSS.",
              "Software Engineer — FinEdge Labs (2021-07 – 2023-01): Delivered accessible component primitives with automated visual checks.",
            ],
          },
        ],
      },
    },
  ],
  releasedContent: null,
};

export function getDevelopmentStudioBundle(
  scenario: StudioScenarioId = "active"
): StudioWorkspaceBundle {
  const cloneResume = (r: StudioResumeRecord): StudioResumeRecord => ({
    ...r,
    requiredProviderIds: [...r.requiredProviderIds],
    unresolvedPlaceholders: [...r.unresolvedPlaceholders],
    atsResults: r.atsResults.map((a) => ({ ...a })),
    roasterFindings: r.roasterFindings.map((f) => ({ ...f })),
    missingInfoRequests: r.missingInfoRequests.map((m) => ({ ...m })),
    generationSteps: r.generationSteps.map((s) => ({ ...s })),
    versions: r.versions.map((v) => ({ ...v })),
    releasedContent: r.releasedContent
      ? {
          ...r.releasedContent,
          sections: r.releasedContent.sections.map((s) => ({ ...s, items: [...s.items] })),
        }
      : null,
  });

  if (scenario === "empty-resumes" || scenario === "no-accepted-jobs") {
    return {
      isIllustrativePreview: true,
      scenario,
      connectionState: "online",
      improverRetriesUsed: 0,
      improverRetryLimit: 3,
      uploadedExistingResumeTitle: null,
      resumes: [],
    };
  }

  if (scenario === "fresher") {
    const fresherDraft: StudioResumeRecord = {
      ...cloneResume(LOCKED_V2_RESUME),
      id: "res-fresher-v1",
      title: "Graduate_Software_Engineer_v1",
      targetJobId: "job-kinetix-fresher",
      targetCompany: "Kinetix Labs",
      targetRole: "Associate Software Engineer",
      resumeType: "fresher",
      layoutFocus: "projects",
      currentVersion: "v1",
      validationStatus: "Awaiting external validation",
      missingInfoRequests: [
        {
          id: "mi-fresher-1",
          category: "education-info",
          placeholderToken: "[COURSEWORK_VERIFICATION_REQUIRED]",
          question: "Confirm relevant Distributed Systems coursework for Kinetix Labs matching.",
          targetSection: "Education",
          profileSectionHref: "/profile?section=education",
          status: "pending",
        },
      ],
      generationSteps: buildWorkflowSteps(
        4,
        5,
        "Awaiting candidate input",
        "Structured for Fresher track (Education & Projects prioritized; zero fabricated employment)."
      ),
    };
    return {
      isIllustrativePreview: true,
      scenario,
      connectionState: "online",
      improverRetriesUsed: 0,
      improverRetryLimit: 3,
      uploadedExistingResumeTitle: "Graduate_Draft_Upload.pdf",
      resumes: [fresherDraft],
    };
  }

  return {
    isIllustrativePreview: true,
    scenario,
    connectionState:
      scenario === "offline" ? "offline" : scenario === "api-error" ? "api-error" : "online",
    improverRetriesUsed: scenario === "improvement-required" ? 1 : 0,
    improverRetryLimit: 3,
    uploadedExistingResumeTitle: "Master_Resume_2025.pdf",
    resumes: [
      cloneResume(VALIDATED_V3_RESUME),
      cloneResume(LOCKED_V2_RESUME),
      cloneResume(REVALIDATION_RESUME),
    ],
  };
}
