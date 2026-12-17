import type {
  AssistantConversation,
  CyclicProviderNode,
  HelpArticle,
  HelpFaqItem,
  SystemNotification,
  SystemScenarioId,
  SystemWorkspaceBundle,
} from "@/lib/system/types";

export { CONSENT_DEFINITIONS } from "@/lib/system/consent-definitions";

const DEV_NOTIFICATIONS: SystemNotification[] = [
  {
    id: "notif-job-kinetix",
    category: "job",
    tabGroup: "job",
    topic: "New matching opportunities",
    timeBucket: "Today",
    title: "Strong job match — Associate Software Engineer at Kinetix Labs",
    message:
      "85% Career Match across TypeScript, React, Python, and PostgreSQL. Review requirements or save for later.",
    relativeTime: "12m ago",
    read: false,
    priority: "High",
    actionLabel: "View Job",
    actionHref: "/jobs",
    linkedJobId: "job-kinetix-fresher",
  },
  {
    id: "notif-ats-aurora",
    category: "ats",
    tabGroup: "resume",
    topic: "Resume ready",
    timeBucket: "Today",
    title: "Resume validated & ready — Aurora_Cloud_FullStack_v3",
    message:
      "All 3 configured external ATS providers passed >= 80% on v3. Released for Validated Editor & My Resumes.",
    relativeTime: "38m ago",
    read: false,
    priority: "High",
    actionLabel: "Open Validated Resume",
    actionHref: "/studio/resumes",
    linkedResumeId: "res-aurora-v3",
  },
  {
    id: "notif-ats-linear",
    category: "ats",
    tabGroup: "resume",
    topic: "ATS validation updates",
    timeBucket: "Today",
    title: "Missing info & provider checks pending — Principal_Product_Engineer_v2",
    message:
      "Draft v2 stays strictly locked until [PROJECT_OUTCOME_REQUIRED] is resolved and external ATS providers return >= 80%.",
    relativeTime: "1h ago",
    read: false,
    priority: "High",
    actionLabel: "Inspect ATS Report",
    actionHref: "/studio/ats-reports",
    linkedResumeId: "res-linear-v2",
  },
  {
    id: "notif-job-deadline",
    category: "job",
    tabGroup: "job",
    topic: "Job deadline reminders",
    timeBucket: "Yesterday",
    title: "Deadline approaching — Aurora Cloud AI (Dec 18)",
    message: "Your saved Senior Full-Stack Engineer role closes in 2 days.",
    relativeTime: "Yesterday",
    read: true,
    priority: "Normal",
    actionLabel: "Open Saved Jobs",
    actionHref: "/saved",
    linkedJobId: "job-vercel-cloud",
  },
  {
    id: "notif-career-conflict",
    category: "profile",
    tabGroup: "career",
    topic: "Career Memory updates",
    timeBucket: "Yesterday",
    title: "Career Memory conflict flagged for B.Tech Graduation Year",
    message:
      "Academic transcript date differs from profile entry. Existing fact preserved pending your confirmation.",
    relativeTime: "Yesterday",
    read: false,
    priority: "Normal",
    actionLabel: "Resolve Conflict",
    actionHref: "/memory",
  },
  {
    id: "notif-doc-verified",
    category: "document",
    tabGroup: "career",
    topic: "Document verification",
    timeBucket: "Last seven days",
    title: "Document awaiting review — AWS_Solutions_Architect_Cert.png",
    message: "Confirm extracted credential ID before syncing into verified Career Memory.",
    relativeTime: "3d ago",
    read: true,
    priority: "Normal",
    actionLabel: "Review Document",
    actionHref: "/documents",
  },
  {
    id: "notif-apply-review",
    category: "application",
    tabGroup: "application",
    topic: "Application requiring review",
    timeBucket: "Yesterday",
    title: "Application requiring review — Aurora Cloud AI",
    message:
      "Apply Agent paused on work authorization and university verification; candidate review required before any manual submission.",
    relativeTime: "Yesterday",
    read: true,
    priority: "Normal",
    actionLabel: "Open Apply Agent",
    actionHref: "/apply-agent",
  },
  {
    id: "notif-apply-missing-info",
    category: "application",
    tabGroup: "application",
    topic: "Missing application information",
    timeBucket: "Last seven days",
    title: "Missing application detail flagged — Test scores left blank",
    message:
      "Apply Agent kept SAT / ACT score blank instead of inventing unavailable numbers. Update manually only if applicable.",
    relativeTime: "2d ago",
    read: true,
    priority: "Normal",
    actionLabel: "Review Answer Library",
    actionHref: "/apply-agent",
  },
  {
    id: "notif-apply-resume-replace",
    category: "ats",
    tabGroup: "resume",
    topic: "Resume replacement required",
    timeBucket: "Last seven days",
    title: "Resume replacement required — Draft v2 blocked by ATS gate",
    message:
      "Selected draft failed >= 80% external ATS check. Switch to an eligible released resume inside Apply Agent.",
    relativeTime: "3d ago",
    read: true,
    priority: "High",
    actionLabel: "Switch Eligible Resume",
    actionHref: "/apply-agent",
    linkedResumeId: "res-linear-v2",
  },
  {
    id: "notif-app-followup",
    category: "application",
    tabGroup: "application",
    topic: "Follow-up reminders",
    timeBucket: "Last seven days",
    title: "Application follow-up scheduled — Aurora Cloud AI",
    message: "Candidate reminder logged for Dec 20 recruiter screening follow-up.",
    relativeTime: "4d ago",
    read: true,
    priority: "Normal",
    actionLabel: "Open Tracker",
    actionHref: "/applications",
  },
  {
    id: "notif-sys-security",
    category: "application",
    tabGroup: "system",
    topic: "Account and security notices",
    timeBucket: "Earlier",
    title: "Security policy reminder — Explicit External ATS Consent",
    message:
      "External ATS submissions require explicit opt-in consent in Settings before documents leave MINI.",
    relativeTime: "10d ago",
    read: true,
    priority: "Low",
    actionLabel: "Review Privacy",
    actionHref: "/settings",
  },
];

const DEV_PROVIDER_CHAIN: CyclicProviderNode[] = [
  {
    order: 1,
    name: "OpenRouter",
    status: "Request queued",
    summary: "Primary model router interface (live credentials configured in backend milestone).",
  },
  {
    order: 2,
    name: "Groq AI",
    status: "Provider available",
    summary: "Fast fallback target #2 in cyclic failover order.",
  },
  {
    order: 3,
    name: "Cerebras",
    status: "Provider available",
    summary: "Fallback target #3 when upstream quota or latency thresholds trigger switch.",
  },
  {
    order: 4,
    name: "Cloudflare Workers AI",
    status: "Provider available",
    summary: "Edge fallback target #4; cycles cleanly back to OpenRouter after recovery.",
  },
];

const DEV_CONVERSATIONS: AssistantConversation[] = [
  {
    id: "conv-linear-prep",
    title: "Linear Labs role alignment review",
    pinned: true,
    updatedAt: "15m ago",
    state: "Awaiting candidate confirmation",
    contextJobId: "job-linear-labs",
    contextResumeId: "res-linear-v2",
    messages: [
      {
        id: "m1",
        role: "user",
        text: "Explain my job match for Linear Labs and what information is missing.",
        timestamp: "10:12 AM",
      },
      {
        id: "m2",
        role: "system-status",
        text: "Illustrative workflow preview: Principal_Product_Engineer_v2 stays locked until missing project outcome is confirmed and external ATS >= 80% passes. No unvalidated draft text is surfaced here.",
        timestamp: "10:12 AM",
        isFixtureNotice: true,
      },
    ],
  },
  {
    id: "conv-aurora-v3",
    title: "Aurora Cloud v3 validated release",
    pinned: false,
    updatedAt: "2d ago",
    state: "Completed",
    contextJobId: "job-vercel-cloud",
    contextResumeId: "res-aurora-v3",
    messages: [
      {
        id: "m3",
        role: "user",
        text: "Show status for Aurora Cloud AI validated resume v3.",
        timestamp: "Dec 11",
      },
      {
        id: "m4",
        role: "system-status",
        text: "Released baseline Aurora_Cloud_FullStack_v3 passed all 3 configured providers (89%, 86%, 91%) in fixture state. Runtime AI inference connects in backend milestone.",
        timestamp: "Dec 11",
        isFixtureNotice: true,
      },
    ],
  },
];

const DEV_HELP_ARTICLES: HelpArticle[] = [
  {
    id: "art-start",
    category: "Getting Started",
    title: "How MINI's End-to-End Career Workflow Operates",
    summary:
      "Understand how My Profile, Career Memory, Job Discovery, Approval, Resume Studio, and External ATS gates work together.",
    steps: [
      "Complete My Profile and confirm facts in Career Memory.",
      "Discover opportunities and explicitly approve roles via Accept and Generate Resume.",
      "Resolve missing information placeholders so Resume Roaster and External ATS checks can verify >= 80%.",
      "Export or refine released resumes inside the Validated Resume Editor.",
    ],
  },
  {
    id: "art-ats",
    category: "ATS Validation",
    title: "Strict Minimum 80% External ATS Validation Policy",
    summary:
      "Every configured external ATS provider must score >= 80% on the exact version and target job before unlocking preview or download.",
    steps: [
      "MINI never averages a passing provider with a failing provider (< 80%).",
      "If any provider is unavailable, retries use controlled cooldowns instead of synthetic fallback scores.",
      "Manual edits or regenerations invalidate old scores and create a new pending version.",
    ],
  },
  {
    id: "art-memory",
    category: "Career Memory",
    title: "Candidate-Controlled Fact Verification & Conflicts",
    summary:
      "Learn how extracted document data is reviewed before updating your persistent Career Memory.",
    steps: [
      "Uploaded documents are staged separately until you confirm extracted fields.",
      "Conflicts compare candidate-entered vs extracted values without silent overwrites.",
    ],
  },
  {
    id: "art-privacy",
    category: "Privacy & Consent",
    title: "Explicit Consent Before External Processing",
    summary:
      "Sensitive third-party sharing and external ATS submission toggles default to off and require explicit opt-in.",
    steps: [
      "Review all 6 consent scopes in Settings > Privacy and Consent.",
      "Revoke permissions or initiate deletion previews cleanly without dark patterns.",
    ],
  },
];

const DEV_FAQS: HelpFaqItem[] = [
  {
    id: "faq-locked",
    question: "Why is my resume locked?",
    answer:
      "A generated resume remains strictly locked until candidate acceptance, factual verification, one-page formatting validation, and >= 80% scores from every configured external ATS website are all satisfied for that exact version.",
  },
  {
    id: "faq-time",
    question: "Why is external validation taking time?",
    answer:
      "External ATS providers execute independently on real third-party platforms with rate-limit safeguards and version-matching checks rather than instant mocked estimates.",
  },
  {
    id: "faq-unavail",
    question: "What happens when an ATS website is unavailable?",
    answer:
      "MINI keeps the resume locked, schedules a controlled cooldown retry, displays the exact unavailable status, and avoids unnecessary resume regeneration.",
  },
  {
    id: "faq-fabricate",
    question: "How does MINI prevent fabricated information?",
    answer:
      "Every bullet in Resume Studio draws solely from verified Career Memory and document-supported facts using Google XYZ framing. Missing metrics use unresolved internal placeholders until you confirm or opt for qualitative wording.",
  },
  {
    id: "faq-approve",
    question: "Why do I need to approve a job?",
    answer:
      "Viewing or saving a job never automatically generates a resume, and generating a resume never automatically submits a job application. You retain full control over every milestone.",
  },
  {
    id: "faq-modify",
    question: "How do I modify an existing resume?",
    answer:
      "Open an already-released version in the Validated Resume Editor inside My Resumes. Any manual edit or AI regeneration creates a new pending version requiring full external ATS revalidation while preserving your prior validated version intact.",
  },
  {
    id: "faq-memory",
    question: "How do I correct my Career Memory?",
    answer:
      "Visit Career Memory (/memory) or My Profile (/profile) to edit confirmed records, inspect source documents, resolve conflicts, or mark optional fields unavailable.",
  },
  {
    id: "faq-notif",
    question: "How do I manage job notifications?",
    answer:
      "Open Notification Center (/notifications) or Settings > Notification Preferences to adjust frequency, quiet hours, timezone, minimum job match % alerts, and channel preferences.",
  },
];

export function getDevelopmentSystemBundle(
  scenario: SystemScenarioId = "active"
): SystemWorkspaceBundle {
  return {
    isIllustrativePreview: true,
    scenario,
    connectionState:
      scenario === "offline" ? "offline" : scenario === "api-error" ? "api-error" : "online",
    notifications:
      scenario === "unread-empty"
        ? DEV_NOTIFICATIONS.map((n) => ({ ...n, read: true }))
        : DEV_NOTIFICATIONS.map((n) => ({ ...n })),
    notificationPrefs: {
      inAppEnabled: true,
      emailEnabled: false,
      telegramEnabled: false,
      browserEnabled: false,
      jobMatchAlerts: true,
      documentUpdates: true,
      resumeUpdates: true,
      applicationReminders: true,
      systemNotifications: true,
      frequency: "Immediate",
      quietHoursEnabled: true,
      quietHoursRange: "22:00 – 07:00",
      timezone: "Asia/Kolkata",
      minimumMatchThreshold: 75,
    },
    conversations: DEV_CONVERSATIONS.map((c) => ({
      ...c,
      messages: c.messages.map((m) => ({ ...m })),
    })),
    providerChain:
      scenario === "assistant-unavailable"
        ? DEV_PROVIDER_CHAIN.map((p) => ({
            ...p,
            status:
              p.name === "OpenRouter"
                ? "Quota exhausted"
                : p.name === "Groq AI"
                  ? "Provider switching"
                  : "Waiting for quota recovery",
          }))
        : DEV_PROVIDER_CHAIN.map((p) => ({ ...p })),
    settings: {
      preferredLanguage: "English",
      timezone: "Asia/Kolkata (UTC+05:30)",
      sidebarCompactDefault: false,
      density: "comfortable",
      reducedMotion: false,
      textScale: "md",
      highContrastFocus: true,
      screenReaderHints: true,
      resumePreferences: {
        aiRecommendedStructure: true,
        careerTrackMode: "experienced",
        preferredType: "experienced",
        preferredLayout: "experience",
        pageSize: "A4",
        fontFamily: "Inter",
        preferredFormat: "PDF",
        resumeLanguage: "English",
        requireConfirmationBeforeGeneration: true,
      },
      // Sensitive third-party & external ATS sharing strictly NOT preselected
      consents: {
        careerProcessing: true,
        documentProcessing: true,
        aiResumeGeneration: false,
        externalAiProcessing: false,
        externalAtsSubmission: false,
        notificationDelivery: true,
      },
      consentHistory: [
        {
          id: "ch-1",
          item: "Career Information Processing",
          action: "Confirmed in workspace preview",
          timestamp: "2026-12-10 09:15",
        },
        {
          id: "ch-2",
          item: "External ATS Validation Submissions",
          action: "Not granted (explicit opt-in required)",
          timestamp: "Pending",
        },
      ],
      security: {
        emailVerified: true,
        twoFactorEnabled: true,
        sessions: [
          {
            id: "sess-1",
            device: "Windows Desktop • Chrome",
            location: "Bengaluru, IN (Preview)",
            current: true,
            active: "Active now",
          },
          {
            id: "sess-2",
            device: "Laptop Secondary Browser",
            location: "Bengaluru, IN",
            current: false,
            active: "2d ago",
          },
        ],
        recentActivity: [
          {
            id: "act-1",
            event: "Workspace fixture session initialized (no credentials stored)",
            timestamp: "Today",
          },
          {
            id: "act-2",
            event: "Two-factor preference checked in Settings",
            timestamp: "2d ago",
          },
        ],
      },
    },
    helpArticles: DEV_HELP_ARTICLES,
    faqs: DEV_FAQS,
  };
}
