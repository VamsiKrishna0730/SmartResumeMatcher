import type { DashboardData, DashboardScenarioId } from "@/lib/dashboard/types";

const BASE_ANALYTICS: DashboardData["analytics"] = {
  activityByRange: {
    "7d": [
      { period: "Mon", matched: 2, saved: 1, accepted: 0 },
      { period: "Tue", matched: 3, saved: 1, accepted: 1 },
      { period: "Wed", matched: 1, saved: 0, accepted: 0 },
      { period: "Thu", matched: 4, saved: 2, accepted: 1 },
      { period: "Fri", matched: 4, saved: 1, accepted: 1 },
    ],
    "30d": [
      { period: "Wk 1", matched: 5, saved: 2, accepted: 1 },
      { period: "Wk 2", matched: 8, saved: 4, accepted: 1 },
      { period: "Wk 3", matched: 11, saved: 5, accepted: 2 },
      { period: "Wk 4", matched: 14, saved: 6, accepted: 3 },
    ],
    "90d": [
      { period: "Oct", matched: 10, saved: 4, accepted: 2 },
      { period: "Nov", matched: 16, saved: 7, accepted: 3 },
      { period: "Dec", matched: 14, saved: 6, accepted: 3 },
    ],
  },
  pipeline: [
    { stage: "Saved", count: 6 },
    { stage: "Ready to apply", count: 2 },
    { stage: "Applied", count: 3 },
    { stage: "Shortlisted", count: 1 },
    { stage: "Interview scheduled", count: 1 },
    { stage: "Offered", count: 0 },
    { stage: "Rejected", count: 1 },
  ],
  sources: [
    { source: "LinkedIn", count: 7 },
    { source: "Telegram", count: 4 },
    { source: "WhatsApp", count: 2 },
    { source: "Other", count: 1 },
  ],
  skillCoverage: [
    { category: "Frontend", matching: 8, missing: 1 },
    { category: "Backend", matching: 6, missing: 1 },
    { category: "Cloud & Infra", matching: 4, missing: 2 },
    { category: "AI & Data", matching: 4, missing: 1 },
  ],
};

const EMPTY_ANALYTICS: DashboardData["analytics"] = {
  activityByRange: { "7d": [], "30d": [], "90d": [] },
  pipeline: [],
  sources: [],
  skillCoverage: [],
};

const ACTIVE_FIXTURE: DashboardData = {
  isIllustrativePreview: true,
  scenario: "active",
  connectionState: "online",
  candidate: {
    firstName: "Ganesh",
    fullName: "Ganesh Rao",
    initials: "GR",
    headline: "Senior Full-Stack Engineer",
    careerSummary:
      "Career memory is synchronized across 22 verified skills and 7 source documents.",
    profileCompletion: 92,
    nextActionLabel: "Discover Jobs",
    nextActionHref: "/jobs",
  },
  metrics: {
    profileCompletion: 92,
    profileCompletionDetail: "1 optional section remaining",
    matchedOpportunities: 14,
    matchedOpportunitiesDetail: "Across LinkedIn, Telegram & WhatsApp",
    validatedResumes: 2,
    validatedResumesDetail: "Passed >= 80% external ATS gate",
    activeApplications: 5,
    activeApplicationsDetail: "3 applied • 1 shortlisted • 1 scheduled",
  },
  jobs: [
    {
      id: "job-linear-labs",
      companyInitials: "LL",
      companyName: "Linear Labs",
      jobTitle: "Principal Product Engineer",
      location: "Remote",
      employmentType: "Full-time",
      workArrangement: "Remote",
      salaryRange: "$165k – $195k",
      matchPercentage: 94,
      matchingSkills: ["TypeScript", "Next.js", "FastAPI", "PostgreSQL"],
      missingSkills: ["Kubernetes"],
      source: "LinkedIn",
      postedDate: "2h ago",
      postedSortOrder: 1,
      saved: true,
      description:
        "Design and build high-precision developer workflows spanning Next.js interfaces and Python backend services.",
      responsibilities: [
        "Lead end-to-end delivery of responsive product surfaces with strict TypeScript.",
        "Collaborate across backend APIs to maintain low-latency state synchronization.",
        "Review architecture choices for accessibility, observability, and reliability.",
      ],
      requiredQualifications: [
        "5+ years building production React / TypeScript applications.",
        "Experience designing REST APIs with Python or FastAPI.",
        "Familiarity with container orchestration (Kubernetes preferred).",
      ],
      matchExplanation:
        "Strong alignment with your verified TypeScript, Next.js, and FastAPI experience from your product engineering history. Kubernetes is flagged honestly as a missing qualification.",
    },
    {
      id: "job-vercel-systems",
      companyInitials: "VL",
      companyName: "Veloce Cloud",
      jobTitle: "Staff AI Systems Engineer",
      location: "Bengaluru, India",
      employmentType: "Full-time",
      workArrangement: "Hybrid",
      salaryRange: "₹42L – ₹52L",
      matchPercentage: 89,
      matchingSkills: ["Python", "FastAPI", "ChromaDB", "React"],
      missingSkills: ["Terraform", "Go"],
      source: "Telegram",
      postedDate: "6h ago",
      postedSortOrder: 2,
      saved: false,
      description:
        "Architect retrieval-augmented workflows, semantic memory isolation, and evaluation pipelines for enterprise tools.",
      responsibilities: [
        "Build multi-provider LLM routing with deterministic fallback and rate-limit safety.",
        "Maintain candidate-isolated vector memory retrieval and provenance verification.",
      ],
      requiredQualifications: [
        "Production experience with Python, FastAPI, and vector search systems.",
        "Strong understanding of semantic matching and evaluation guardrails.",
      ],
      matchExplanation:
        "Matches your verified Python, FastAPI, and ChromaDB project records. Terraform and Go appear in the role requirements and are not in your verified Career Memory.",
    },
    {
      id: "job-northstar",
      companyInitials: "NS",
      companyName: "Northstar Analytics",
      jobTitle: "Senior Frontend Architect",
      location: "Hyderabad, India",
      employmentType: "Full-time",
      workArrangement: "Onsite",
      salaryRange: null,
      matchPercentage: 84,
      matchingSkills: ["TypeScript", "React", "Tailwind CSS", "System Design"],
      missingSkills: ["GraphQL"],
      source: "WhatsApp",
      postedDate: "1d ago",
      postedSortOrder: 3,
      saved: false,
      description:
        "Own design system architecture, accessibility standards, and data-dense analytics dashboards.",
      responsibilities: [
        "Maintain multi-theme design token pipelines meeting WCAG 2.2 AA contrast.",
        "Partner with product teams to deliver keyboard-accessible tables and charts.",
      ],
      requiredQualifications: [
        "Deep expertise in React, TypeScript, and modern CSS design systems.",
        "Experience with GraphQL schema integration.",
      ],
      matchExplanation:
        "Your verified design-system and React engineering projects align closely; GraphQL is listed as a gap.",
    },
  ],
  careerMemory: {
    completeness: 92,
    lastSynced: "Synced 4m ago",
    syncState: "Synced",
    nodes: [
      { id: "skills", label: "Skills", count: 22, summary: "Verified technical & domain skills" },
      { id: "education", label: "Education", count: 2, summary: "Degrees & academic records" },
      { id: "experience", label: "Experience", count: 4, summary: "Confirmed work roles" },
      { id: "projects", label: "Projects", count: 6, summary: "Verified technical builds" },
      { id: "certifications", label: "Certifications", count: 3, summary: "Confirmed credentials" },
      { id: "documents", label: "Documents", count: 7, summary: "Verified source uploads" },
    ],
  },
  recommendations: [
    {
      id: "rec-summary",
      title: "Complete your professional summary",
      description: "Adding 2 concise sentences improves semantic alignment for Principal roles.",
      actionLabel: "Update profile",
      actionHref: "/profile",
      category: "profile",
    },
    {
      id: "rec-cert",
      title: "Verify your latest certificate",
      description:
        "1 extracted cloud credential awaits your confirmation before Career Memory sync.",
      actionLabel: "Review document",
      actionHref: "/documents",
      category: "document",
    },
    {
      id: "rec-matches",
      title: "Review newly matched opportunities",
      description: "2 high-alignment roles from LinkedIn and Telegram match your verified stack.",
      actionLabel: "View matches",
      actionHref: "/matches",
      category: "jobs",
    },
  ],
  resumes: [
    {
      id: "res-linear-v2",
      title: "Linear_Labs_Principal_Engineer",
      targetRole: "Principal Product Engineer",
      targetCompany: "Linear Labs",
      version: "v2",
      updatedAt: "2h ago",
      validationStatus: "Ready to download",
      passesExternalAtsGate: true,
      externalAtsSummary: "Illustrative: Passed all configured external ATS checks (>= 80%)",
    },
    {
      id: "res-veloce-v1",
      title: "Veloce_Cloud_AI_Systems",
      targetRole: "Staff AI Systems Engineer",
      targetCompany: "Veloce Cloud",
      version: "v1",
      updatedAt: "45m ago",
      validationStatus: "Awaiting external validation",
      passesExternalAtsGate: false,
      externalAtsSummary: null,
    },
    {
      id: "res-northstar-v1",
      title: "Northstar_Frontend_Architect",
      targetRole: "Senior Frontend Architect",
      targetCompany: "Northstar Analytics",
      version: "v1",
      updatedAt: "Yesterday",
      validationStatus: "Validation failed",
      passesExternalAtsGate: false,
      externalAtsSummary: null,
    },
  ],
  analytics: BASE_ANALYTICS,
  notifications: [
    {
      id: "notif-1",
      category: "job",
      title: "New 94% Career Match",
      message:
        "Principal Product Engineer at Linear Labs aligns with your TypeScript & FastAPI memory.",
      relativeTime: "18m ago",
      read: false,
      actionLabel: "Inspect match",
      actionHref: "/matches",
    },
    {
      id: "notif-2",
      category: "document",
      title: "Certificate Extraction Ready",
      message: "Review extracted credential details before indexing into Career Memory.",
      relativeTime: "1h ago",
      read: false,
      actionLabel: "Review upload",
      actionHref: "/documents",
    },
    {
      id: "notif-3",
      category: "ats",
      title: "External ATS Validation Passed (v2)",
      message: "Linear_Labs_Principal_Engineer v2 cleared the >= 80% gate and is ready.",
      relativeTime: "2h ago",
      read: false,
      actionLabel: "Open ATS Report",
      actionHref: "/studio/ats-reports",
    },
    {
      id: "notif-4",
      category: "application",
      title: "Application Follow-up Reminder",
      message: "Check status for your submitted Senior Product Engineer application.",
      relativeTime: "1d ago",
      read: true,
      actionLabel: "View tracker",
      actionHref: "/applications",
    },
  ],
};

export function getDevelopmentDashboardFixture(scenario: DashboardScenarioId): DashboardData {
  if (scenario === "new-candidate") {
    return {
      isIllustrativePreview: true,
      scenario,
      connectionState: "online",
      candidate: {
        firstName: "Ganesh",
        fullName: "Ganesh Rao",
        initials: "GR",
        headline: "Profile Setup Pending",
        careerSummary:
          "Complete onboarding or upload a verified resume to initialize your Career Memory.",
        profileCompletion: 0,
        nextActionLabel: "Complete Profile",
        nextActionHref: "/onboarding",
      },
      metrics: {
        profileCompletion: 0,
        profileCompletionDetail: "Start 8-step onboarding",
        matchedOpportunities: 0,
        matchedOpportunitiesDetail: "Requires verified skills & preferences",
        validatedResumes: 0,
        validatedResumesDetail: "No resumes generated yet",
        activeApplications: 0,
        activeApplicationsDetail: "No active applications",
      },
      jobs: [],
      careerMemory: {
        completeness: 0,
        lastSynced: "Not synced yet",
        syncState: "Not Initialized",
        nodes: [
          { id: "skills", label: "Skills", count: 0, summary: "No verified skills yet" },
          { id: "education", label: "Education", count: 0, summary: "No education records yet" },
          { id: "experience", label: "Experience", count: 0, summary: "No roles added yet" },
          { id: "projects", label: "Projects", count: 0, summary: "No projects added yet" },
          { id: "certifications", label: "Certifications", count: 0, summary: "None verified" },
          { id: "documents", label: "Documents", count: 0, summary: "No documents uploaded" },
        ],
      },
      recommendations: [
        {
          id: "rec-start-onboarding",
          title: "Complete your candidate onboarding",
          description: "Add education, skills, and preferences to enable job matching.",
          actionLabel: "Start onboarding",
          actionHref: "/onboarding",
          category: "profile",
        },
        {
          id: "rec-upload-doc",
          title: "Upload an existing resume or certificate",
          description: "Extract structured history and confirm facts into Career Memory.",
          actionLabel: "Open Document Manager",
          actionHref: "/documents",
          category: "document",
        },
      ],
      resumes: [],
      analytics: EMPTY_ANALYTICS,
      notifications: [],
    };
  }

  if (scenario === "incomplete-profile") {
    return {
      ...ACTIVE_FIXTURE,
      scenario,
      candidate: {
        ...ACTIVE_FIXTURE.candidate,
        profileCompletion: 45,
        careerSummary:
          "Your profile is 45% complete. Add projects and preferences for stronger matches.",
        nextActionLabel: "Complete Profile",
        nextActionHref: "/onboarding",
      },
      metrics: {
        profileCompletion: 45,
        profileCompletionDetail: "Missing projects & preferences",
        matchedOpportunities: 4,
        matchedOpportunitiesDetail: "Limited until profile completes",
        validatedResumes: 0,
        validatedResumesDetail: "Accept an opportunity to generate",
        activeApplications: 1,
        activeApplicationsDetail: "1 saved opportunity",
      },
      jobs: ACTIVE_FIXTURE.jobs.slice(0, 1),
      resumes: [],
      careerMemory: {
        ...ACTIVE_FIXTURE.careerMemory,
        completeness: 45,
        syncState: "Pending Review",
      },
    };
  }

  if (scenario === "pending-validation") {
    return {
      ...ACTIVE_FIXTURE,
      scenario,
      metrics: {
        ...ACTIVE_FIXTURE.metrics,
        validatedResumes: 0,
        validatedResumesDetail: "1 draft locked during external ATS check",
      },
      resumes: ACTIVE_FIXTURE.resumes.filter((r) => !r.passesExternalAtsGate),
    };
  }

  if (scenario === "offline") {
    return {
      ...ACTIVE_FIXTURE,
      scenario,
      connectionState: "offline",
    };
  }

  if (scenario === "api-error") {
    return {
      ...ACTIVE_FIXTURE,
      scenario,
      connectionState: "api-error",
    };
  }

  return ACTIVE_FIXTURE;
}
