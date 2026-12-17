import type { LucideIcon } from "lucide-react";
import {
  Bell,
  Bookmark,
  Bot,
  Briefcase,
  Cpu,
  FileBarChart2,
  FileCheck2,
  FileEdit,
  FileText,
  FolderKanban,
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  Search,
  Settings,
  Sparkles,
  User,
  Wand2,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  badgeKey?: "notifications";
}

export interface NavGroup {
  title: string;
  items: NavItem[];
}

export const WORKSPACE_NAV_GROUPS: NavGroup[] = [
  {
    title: "OVERVIEW",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    title: "MY CAREER",
    items: [
      { label: "My Profile", href: "/profile", icon: User },
      { label: "Career Memory", href: "/memory", icon: Cpu },
      { label: "Document Manager", href: "/documents", icon: FolderOpen },
    ],
  },
  {
    title: "OPPORTUNITIES",
    items: [
      { label: "Job Discovery", href: "/jobs", icon: Search },
      { label: "Matched Jobs", href: "/matches", icon: Sparkles },
      { label: "Saved Jobs", href: "/saved", icon: Bookmark },
      { label: "My Applications", href: "/applications", icon: FolderKanban },
      { label: "Apply Agent", href: "/apply-agent", icon: Wand2 },
    ],
  },
  {
    title: "RESUME STUDIO",
    items: [
      { label: "Resume Builder", href: "/studio/builder", icon: FileEdit },
      { label: "Resume Analyzer", href: "/studio/analyzer", icon: FileBarChart2 },
      { label: "ATS Reports", href: "/studio/ats-reports", icon: FileCheck2 },
      { label: "My Resumes", href: "/studio/resumes", icon: FileText },
    ],
  },
  {
    title: "INTELLIGENCE",
    items: [
      { label: "MINI Assistant", href: "/assistant", icon: Bot },
      { label: "Notifications", href: "/notifications", icon: Bell, badgeKey: "notifications" },
    ],
  },
  {
    title: "SYSTEM",
    items: [
      { label: "Settings", href: "/settings", icon: Settings },
      { label: "Help and Support", href: "/help", icon: HelpCircle },
    ],
  },
];

export const ALL_WORKSPACE_ITEMS: NavItem[] = WORKSPACE_NAV_GROUPS.flatMap((group) => group.items);

export const PENDING_MODULE_METADATA: Record<
  string,
  { title: string; group: string; description: string; plannedCapabilities: string[] }
> = {
  "/profile": {
    title: "My Profile",
    group: "My Career",
    description:
      "Structured candidate profile management with verified sections, autosave, and Career Memory sync.",
    plannedCapabilities: [
      "Personal details, contact links, and work authorization",
      "Dynamic education, experience, projects, and certifications",
      "Profile completeness diagnostics and Career Memory sync status",
    ],
  },
  "/memory": {
    title: "Career Memory",
    group: "My Career",
    description:
      "Candidate-isolated semantic career knowledge powered by ChromaDB with provenance and conflict controls.",
    plannedCapabilities: [
      "Interactive career knowledge graph paired with accessible list view",
      "Verified vs. pending-confirmation records and conflict resolution",
      "Candidate-controlled editing, semantic search, and deletion",
    ],
  },
  "/documents": {
    title: "Document Manager",
    group: "My Career",
    description:
      "Upload resumes, transcripts, and certificates for CPU-compatible OCR extraction and explicit verification.",
    plannedCapabilities: [
      "Drag-and-drop PDF, DOCX, and image upload pipeline",
      "Side-by-side extraction review before Career Memory indexing",
      "Duplicate detection and secure document removal",
    ],
  },
  "/jobs": {
    title: "Job Discovery",
    group: "Opportunities",
    description:
      "Authorized opportunity feeds across LinkedIn, Telegram, WhatsApp, and configured sources.",
    plannedCapabilities: [
      "Split-view search with source, location, salary, and arrangement filters",
      "Duplicate and expired listing detection",
      "Explicit candidate Save, Reject, and Accept controls",
    ],
  },
  "/matches": {
    title: "Matched Jobs",
    group: "Opportunities",
    description:
      "Explainable Career Memory matching comparing verified skills and projects against job requirements.",
    plannedCapabilities: [
      "Weighted match breakdown separated clearly from external ATS scores",
      "Matching vs. missing qualification comparison",
      "Candidate approval gate before resume generation",
    ],
  },
  "/saved": {
    title: "Saved Jobs",
    group: "Opportunities",
    description: "Bookmarked opportunities awaiting candidate review or acceptance.",
    plannedCapabilities: [
      "Filter saved opportunities by arrangement, source, or match alignment",
      "One-click review and acceptance when ready to generate a tailored resume",
    ],
  },
  "/applications": {
    title: "My Applications",
    group: "Opportunities",
    description:
      "Track saved, ready-to-apply, applied, shortlisted, interview-scheduled, offered, and closed roles.",
    plannedCapabilities: [
      "Kanban and table views linked to exact validated resume versions",
      "Follow-up reminders, private notes, and status history",
    ],
  },
  "/studio/builder": {
    title: "Resume Builder",
    group: "Resume Studio",
    description:
      "Personalized resume workspace supporting fresher, experienced, and role-specific generation after opportunity acceptance.",
    plannedCapabilities: [
      "Real discrete pipeline stage streaming with factual consistency checks",
      "Strict access lock until external ATS validation reaches >= 80%",
    ],
  },
  "/studio/analyzer": {
    title: "Resume Analyzer",
    group: "Resume Studio",
    description:
      "Pre-submission quality and factual consistency diagnostics grounded strictly in Career Memory.",
    plannedCapabilities: [
      "Readability, structure, and verified keyword coverage diagnostics",
      "Fact-grounded improvement recommendations",
    ],
  },
  "/studio/ats-reports": {
    title: "ATS Reports",
    group: "Resume Studio",
    description:
      "Genuine external ATS validation results across configured checking websites (>= 80% required).",
    plannedCapabilities: [
      "Per-website score gauges, keyword feedback, and availability status",
      "Consent audit trail and retry cycle history",
    ],
  },
  "/studio/resumes": {
    title: "My Resumes",
    group: "Resume Studio",
    description:
      "Versioned library of externally validated resumes ready for preview, editing, and PDF/DOCX export.",
    plannedCapabilities: [
      "Strict release lock hiding unvalidated versions across UI and APIs",
      "Version history comparison and validated document downloads",
    ],
  },
  "/assistant": {
    title: "MINI Assistant",
    group: "Intelligence",
    description:
      "Context-aware career assistant backed by verified Career Memory and multi-provider AI routing.",
    plannedCapabilities: [
      "Explain job matches, review ATS feedback, and summarize career memory",
      "Factual grounding with explicit source attribution",
    ],
  },
  "/notifications": {
    title: "Notifications",
    group: "Intelligence",
    description:
      "Real-time alerts for job matches, document extractions, external ATS checks, and reminders.",
    plannedCapabilities: ["Read/unread filters, actionable match alerts, and preference controls"],
  },
  "/settings": {
    title: "Settings",
    group: "System",
    description: "Theme preferences, consent controls, connected job sources, and data management.",
    plannedCapabilities: [
      "Midnight Aurora, Lavender Cloud, and Obsidian Intelligence appearance controls",
      "External ATS submission consent defaults and Career Memory deletion controls",
    ],
  },
  "/help": {
    title: "Help and Support",
    group: "System",
    description:
      "Guides on Career Memory provenance, job matching, and strict >= 80% external ATS validation.",
    plannedCapabilities: ["Workflow documentation and candidate privacy controls"],
  },
};

export const WORKSPACE_QUICK_ICON = Briefcase;
