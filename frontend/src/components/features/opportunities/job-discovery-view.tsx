"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bookmark,
  Briefcase,
  ChevronRight,
  Clock,
  FilePlus2,
  Filter,
  LayoutGrid,
  List,
  MapPin,
  Radio,
  RotateCcw,
  Search,
  Sparkles,
  WifiOff,
  X,
} from "lucide-react";

import { CandidateApprovalDialog } from "@/components/features/opportunities/candidate-approval-dialog";
import { JobDetailWorkspace } from "@/components/features/opportunities/job-detail-workspace";
import { ManualJobModal } from "@/components/features/opportunities/manual-job-modal";
import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { SourceManagementDrawer } from "@/components/features/opportunities/source-management-drawer";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import type {
  CurrencyCode,
  EmploymentType,
  ExperienceLevel,
  ExtendedJobSourcePlatform,
  OpportunityJob,
  OpportunityScenarioId,
  OpportunityWorkspaceBundle,
} from "@/lib/opportunities/types";
import type { WorkArrangement } from "@/lib/dashboard/types";

const SEARCH_SUGGESTIONS = ["TypeScript", "FastAPI", "PostgreSQL", "Next.js", "Python"] as const;

interface JobFiltersState {
  query: string;
  location: string;
  company: string;
  skill: string;
  country: string;
  stateProvince: string;
  city: string;
  workArrangement: "all" | WorkArrangement;
  employmentType: "all" | EmploymentType;
  experienceLevel: "all" | ExperienceLevel;
  minExpYears: string;
  maxExpYears: string;
  minSalary: string;
  currency: "all" | CurrencyCode;
  postedWindow: "all" | "1d" | "3d" | "7d";
  deadlineWindow: "all" | "has-deadline" | "7d";
  source: "all" | ExtendedJobSourcePlatform;
  minMatch: string;
  workAuth: string;
  includeExpired: boolean;
  includeRejected: boolean;
}

const DEFAULT_FILTERS: JobFiltersState = {
  query: "",
  location: "",
  company: "",
  skill: "",
  country: "",
  stateProvince: "",
  city: "",
  workArrangement: "all",
  employmentType: "all",
  experienceLevel: "all",
  minExpYears: "",
  maxExpYears: "",
  minSalary: "",
  currency: "all",
  postedWindow: "all",
  deadlineWindow: "all",
  source: "all",
  minMatch: "",
  workAuth: "",
  includeExpired: true,
  includeRejected: false,
};

interface JobDiscoveryViewProps {
  initialScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
}

export function JobDiscoveryView({ initialScenarios }: JobDiscoveryViewProps) {
  const { notify } = useToast();
  const {
    bundle,
    switchScenario,
    toggleSave,
    rejectJob,
    restoreRejectedJob,
    markViewed,
    reportExpired,
    openApprovalForJob,
    markAllNotificationsRead,
    toggleNotificationRead,
  } = useOpportunitySession(initialScenarios);

  const [filters, setFilters] = React.useState<JobFiltersState>(DEFAULT_FILTERS);
  const [showAdvanced, setShowAdvanced] = React.useState(false);
  const [sortBy, setSortBy] = React.useState<"relevance" | "latest" | "salary" | "match">(
    "relevance"
  );
  const [viewMode, setViewMode] = React.useState<"list" | "grid">("list");
  const [selectedJobId, setSelectedJobId] = React.useState<string>("job-linear-labs");
  const [mobileDetailOpen, setMobileDetailOpen] = React.useState(false);
  const [sourcesOpen, setSourcesOpen] = React.useState(false);
  const [manualOpen, setManualOpen] = React.useState(false);

  const activeBundle = bundle ?? initialScenarios.active;
  const isOffline = activeBundle.connectionState !== "online";
  const rejectedSet = React.useMemo(
    () => new Set(activeBundle.rejectedJobIds),
    [activeBundle.rejectedJobIds]
  );
  const acceptedSet = React.useMemo(
    () => new Set(activeBundle.applications.map((a) => a.jobId)),
    [activeBundle.applications]
  );

  const enabledSourcePlatforms = React.useMemo(
    () => new Set(activeBundle.sources.filter((s) => s.enabled).map((s) => s.platform)),
    [activeBundle.sources]
  );

  const filteredJobs = React.useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const loc = filters.location.trim().toLowerCase();
    const comp = filters.company.trim().toLowerCase();
    const skill = filters.skill.trim().toLowerCase();
    const country = filters.country.trim().toLowerCase();
    const state = filters.stateProvince.trim().toLowerCase();
    const city = filters.city.trim().toLowerCase();
    const auth = filters.workAuth.trim().toLowerCase();
    const minExp = filters.minExpYears ? Number(filters.minExpYears) : null;
    const maxExp = filters.maxExpYears ? Number(filters.maxExpYears) : null;
    const minSal = filters.minSalary ? Number(filters.minSalary) : null;
    const minMatch = filters.minMatch ? Number(filters.minMatch) : null;

    return activeBundle.jobs
      .filter((job) => {
        if (!job.isManualEntry && !enabledSourcePlatforms.has(job.sourcePlatform)) return false;
        if (!filters.includeExpired && job.isExpired) return false;
        if (!filters.includeRejected && rejectedSet.has(job.id)) return false;

        if (q) {
          const hay =
            `${job.jobTitle} ${job.companyName} ${job.keywords.join(" ")} ${job.matchingSkills.join(" ")} ${job.missingSkills.join(" ")} ${job.description}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        if (loc) {
          const locHay =
            `${job.location} ${job.city} ${job.stateProvince} ${job.country}`.toLowerCase();
          if (!locHay.includes(loc)) return false;
        }
        if (comp && !job.companyName.toLowerCase().includes(comp)) return false;
        if (skill) {
          const skillsHay =
            `${job.keywords.join(" ")} ${job.matchingSkills.join(" ")} ${job.missingSkills.join(" ")}`.toLowerCase();
          if (!skillsHay.includes(skill)) return false;
        }
        if (country && !job.country.toLowerCase().includes(country)) return false;
        if (state && !job.stateProvince.toLowerCase().includes(state)) return false;
        if (city && !job.city.toLowerCase().includes(city)) return false;
        if (filters.workArrangement !== "all" && job.workArrangement !== filters.workArrangement)
          return false;
        if (filters.employmentType !== "all" && job.employmentType !== filters.employmentType)
          return false;
        if (filters.experienceLevel !== "all" && job.experienceLevel !== filters.experienceLevel)
          return false;
        if (minExp !== null && (job.minExperienceYears === null || job.minExperienceYears < minExp))
          return false;
        if (maxExp !== null && (job.minExperienceYears === null || job.minExperienceYears > maxExp))
          return false;
        if (filters.currency !== "all" && job.currency !== filters.currency) return false;
        if (minSal !== null && (job.salaryMax === null || job.salaryMax < minSal)) return false;
        if (filters.postedWindow === "1d" && job.postedDaysAgo > 1) return false;
        if (filters.postedWindow === "3d" && job.postedDaysAgo > 3) return false;
        if (filters.postedWindow === "7d" && job.postedDaysAgo > 7) return false;
        if (filters.deadlineWindow === "has-deadline" && !job.deadline) return false;
        if (
          filters.deadlineWindow === "7d" &&
          (job.daysUntilDeadline === null || job.daysUntilDeadline < 0 || job.daysUntilDeadline > 7)
        ) {
          return false;
        }
        if (filters.source !== "all" && job.sourcePlatform !== filters.source) return false;
        if (minMatch !== null && (job.matchPercentage === null || job.matchPercentage < minMatch))
          return false;
        if (auth && !(job.workAuthorizationRequirement ?? "").toLowerCase().includes(auth))
          return false;
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "latest") return a.postedDaysAgo - b.postedDaysAgo;
        if (sortBy === "salary") return (b.salaryMax ?? -1) - (a.salaryMax ?? -1);
        if (sortBy === "match" || sortBy === "relevance") {
          if (a.isExpired !== b.isExpired) return a.isExpired ? 1 : -1;
          return (b.matchPercentage ?? -1) - (a.matchPercentage ?? -1);
        }
        return 0;
      });
  }, [activeBundle.jobs, enabledSourcePlatforms, filters, rejectedSet, sortBy]);

  const selectedJob = filteredJobs.find((j) => j.id === selectedJobId) ?? filteredJobs[0] ?? null;

  const activeFilterChips: Array<{ key: string; label: string; clear: () => void }> = [];
  if (filters.query)
    activeFilterChips.push({
      key: "query",
      label: `Search: ${filters.query}`,
      clear: () => setFilters((f) => ({ ...f, query: "" })),
    });
  if (filters.location)
    activeFilterChips.push({
      key: "location",
      label: `Location: ${filters.location}`,
      clear: () => setFilters((f) => ({ ...f, location: "" })),
    });
  if (filters.workArrangement !== "all")
    activeFilterChips.push({
      key: "arr",
      label: `Mode: ${filters.workArrangement}`,
      clear: () => setFilters((f) => ({ ...f, workArrangement: "all" })),
    });
  if (filters.employmentType !== "all")
    activeFilterChips.push({
      key: "emp",
      label: `Type: ${filters.employmentType}`,
      clear: () => setFilters((f) => ({ ...f, employmentType: "all" })),
    });
  if (filters.experienceLevel !== "all")
    activeFilterChips.push({
      key: "lvl",
      label: `Level: ${filters.experienceLevel}`,
      clear: () => setFilters((f) => ({ ...f, experienceLevel: "all" })),
    });
  if (filters.source !== "all")
    activeFilterChips.push({
      key: "src",
      label: `Source: ${filters.source}`,
      clear: () => setFilters((f) => ({ ...f, source: "all" })),
    });
  if (filters.currency !== "all")
    activeFilterChips.push({
      key: "cur",
      label: `Currency: ${filters.currency}`,
      clear: () => setFilters((f) => ({ ...f, currency: "all" })),
    });
  if (filters.skill)
    activeFilterChips.push({
      key: "skill",
      label: `Skill: ${filters.skill}`,
      clear: () => setFilters((f) => ({ ...f, skill: "" })),
    });
  if (filters.minMatch)
    activeFilterChips.push({
      key: "match",
      label: `Min Match: ${filters.minMatch}%`,
      clear: () => setFilters((f) => ({ ...f, minMatch: "" })),
    });

  const handleSelectJob = (job: OpportunityJob) => {
    setSelectedJobId(job.id);
    markViewed(job.id);
    if (typeof window !== "undefined" && window.innerWidth < 1024) {
      setMobileDetailOpen(true);
    }
  };

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(s === "pending-validation" ? "active" : s);
  };

  const connectedSourceCount = activeBundle.sources.filter((s) => s.enabled).length;

  return (
    <WorkspaceShell
      pageTitle="Job Discovery"
      breadcrumbGroup="Opportunities"
      candidate={activeBundle.candidate}
      jobs={projectDashboardJobsFromBundle(activeBundle)}
      resumes={activeBundle.resumes}
      notifications={activeBundle.notifications}
      onMarkAllNotificationsRead={markAllNotificationsRead}
      onToggleNotificationRead={toggleNotificationRead}
      onSelectJobFromPalette={(job) => {
        setSelectedJobId(job.id);
        markViewed(job.id);
      }}
      isDevPreview={activeBundle.isIllustrativePreview}
      scenario={
        activeBundle.scenario === "offline"
          ? "offline"
          : activeBundle.scenario === "api-error"
            ? "api-error"
            : "active"
      }
      onScenarioChange={handleShellScenario}
      apiAvailable={activeBundle.connectionState === "online"}
      externalOverlayOpen={sourcesOpen || manualOpen || mobileDetailOpen}
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Illustrative Feed</Badge>
            <span className="text-foreground-secondary">
              External scrapers and social channel relays remain disconnected until job-connector
              milestones.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="jobs-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="jobs-scenario"
              value={activeBundle.scenario}
              onChange={(e) => switchScenario(e.target.value as OpportunityScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Opportunities</option>
              <option value="new-candidate">New Candidate (No Memory)</option>
              <option value="incomplete-profile">Incomplete Profile</option>
              <option value="offline">Offline State</option>
              <option value="api-error">API Unavailable</option>
            </select>
          </div>
        </div>

        {isOffline && activeBundle.connectionState === "offline" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-lg border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs"
          >
            <WifiOff className="h-4 w-4 text-status-warning" aria-hidden="true" />
            <span>
              Offline mode active — cached opportunity fixtures shown; mutations disabled.
            </span>
          </div>
        )}

        {activeBundle.connectionState === "api-error" ? (
          <ErrorState
            title="Job discovery service unavailable"
            code="jobs_unavailable"
            message="Unable to fetch job discovery listings right now."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <>
            <Card className="p-5">
              <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 lg:flex-row lg:items-center">
                <div>
                  <h2 className="font-display text-2xl font-bold text-foreground">
                    Discover Opportunities
                  </h2>
                  <p className="mt-1 text-xs text-foreground-secondary">
                    Explore opportunities aligned with your career goals.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => setSourcesOpen(true)}
                  >
                    <Radio className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
                    Connected Sources ({connectedSourceCount}/{activeBundle.sources.length})
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={isOffline}
                    onClick={() => setManualOpen(true)}
                  >
                    <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Add Job Manually
                  </Button>
                  <Link
                    href="/matches"
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-secondary px-3 text-xs font-medium text-foreground hover:border-active"
                  >
                    Matched Jobs
                    <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-12">
                <div className="relative lg:col-span-5">
                  <Search
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-foreground-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Search job title, skills, or company"
                    placeholder="Search title, keywords, skills, or company..."
                    value={filters.query}
                    onChange={(e) => setFilters((f) => ({ ...f, query: e.target.value }))}
                    className="h-10 w-full rounded-md border border-border bg-secondary pl-9 pr-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                  />
                </div>

                <div className="relative lg:col-span-3">
                  <MapPin
                    className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-foreground-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Search location"
                    placeholder="Location (city, state, country)..."
                    value={filters.location}
                    onChange={(e) => setFilters((f) => ({ ...f, location: e.target.value }))}
                    className="h-10 w-full rounded-md border border-border bg-secondary pl-9 pr-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 lg:col-span-4 lg:justify-end">
                  <Button
                    type="button"
                    size="sm"
                    variant={showAdvanced ? "secondary" : "outline"}
                    onClick={() => setShowAdvanced((v) => !v)}
                  >
                    <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                    Advanced Filters
                  </Button>

                  <select
                    aria-label="Sort opportunities"
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as "relevance" | "latest" | "salary" | "match")
                    }
                    className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                  >
                    <option value="relevance">Sort: Relevance</option>
                    <option value="latest">Sort: Latest</option>
                    <option value="salary">Sort: Salary</option>
                    <option value="match">Sort: Match Score</option>
                  </select>

                  <div className="flex rounded-md border border-border bg-secondary p-0.5">
                    <button
                      type="button"
                      aria-label="List split view"
                      aria-pressed={viewMode === "list"}
                      onClick={() => setViewMode("list")}
                      className={`rounded p-1.5 ${
                        viewMode === "list"
                          ? "bg-card text-foreground shadow-card"
                          : "text-foreground-muted hover:text-foreground"
                      }`}
                    >
                      <List className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label="Grid view"
                      aria-pressed={viewMode === "grid"}
                      onClick={() => setViewMode("grid")}
                      className={`rounded p-1.5 ${
                        viewMode === "grid"
                          ? "bg-card text-foreground shadow-card"
                          : "text-foreground-muted hover:text-foreground"
                      }`}
                    >
                      <LayoutGrid className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    Clear
                  </Button>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                <span className="text-foreground-muted">Suggestions:</span>
                {SEARCH_SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setFilters((f) => ({ ...f, query: term }))}
                    className="rounded-md border border-border bg-secondary px-2 py-0.5 text-[11px] text-foreground-secondary hover:border-active hover:text-foreground"
                  >
                    {term}
                  </button>
                ))}
              </div>

              {showAdvanced && (
                <div
                  id="advanced-filters-panel"
                  className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-border bg-secondary/75 p-4 text-xs sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5"
                >
                  <input
                    type="text"
                    aria-label="Filter by company"
                    placeholder="Company name..."
                    value={filters.company}
                    onChange={(e) => setFilters((f) => ({ ...f, company: e.target.value }))}
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  />
                  <input
                    type="text"
                    aria-label="Filter by technical skill"
                    placeholder="Technical skill..."
                    value={filters.skill}
                    onChange={(e) => setFilters((f) => ({ ...f, skill: e.target.value }))}
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  />
                  <input
                    type="text"
                    aria-label="Filter by country"
                    placeholder="Country..."
                    value={filters.country}
                    onChange={(e) => setFilters((f) => ({ ...f, country: e.target.value }))}
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  />
                  <input
                    type="text"
                    aria-label="Filter by state or province"
                    placeholder="State / Province..."
                    value={filters.stateProvince}
                    onChange={(e) => setFilters((f) => ({ ...f, stateProvince: e.target.value }))}
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  />
                  <input
                    type="text"
                    aria-label="Filter by city"
                    placeholder="City..."
                    value={filters.city}
                    onChange={(e) => setFilters((f) => ({ ...f, city: e.target.value }))}
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  />

                  <select
                    aria-label="Work arrangement filter"
                    value={filters.workArrangement}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        workArrangement: e.target.value as JobFiltersState["workArrangement"],
                      }))
                    }
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  >
                    <option value="all">All Arrangements</option>
                    <option value="Remote">Remote</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Onsite">On-site</option>
                  </select>

                  <select
                    aria-label="Employment type filter"
                    value={filters.employmentType}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        employmentType: e.target.value as JobFiltersState["employmentType"],
                      }))
                    }
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  >
                    <option value="all">All Employment Types</option>
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Contract">Contract</option>
                    <option value="Internship">Internship</option>
                  </select>

                  <select
                    aria-label="Career level filter"
                    value={filters.experienceLevel}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        experienceLevel: e.target.value as JobFiltersState["experienceLevel"],
                      }))
                    }
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  >
                    <option value="all">Fresher &amp; Experienced</option>
                    <option value="Fresher">Fresher</option>
                    <option value="Experienced">Experienced</option>
                  </select>

                  <div className="flex gap-2">
                    <input
                      type="number"
                      min={0}
                      aria-label="Minimum years of experience"
                      placeholder="Min yrs"
                      value={filters.minExpYears}
                      onChange={(e) => setFilters((f) => ({ ...f, minExpYears: e.target.value }))}
                      className="h-9 w-1/2 rounded-md border border-border bg-card px-2.5 text-foreground"
                    />
                    <input
                      type="number"
                      min={0}
                      aria-label="Maximum years of experience"
                      placeholder="Max yrs"
                      value={filters.maxExpYears}
                      onChange={(e) => setFilters((f) => ({ ...f, maxExpYears: e.target.value }))}
                      className="h-9 w-1/2 rounded-md border border-border bg-card px-2.5 text-foreground"
                    />
                  </div>

                  <div className="flex gap-2">
                    <select
                      aria-label="Currency filter"
                      value={filters.currency}
                      onChange={(e) =>
                        setFilters((f) => ({
                          ...f,
                          currency: e.target.value as JobFiltersState["currency"],
                        }))
                      }
                      className="h-9 w-24 rounded-md border border-border bg-card px-2 text-foreground"
                    >
                      <option value="all">Currency</option>
                      <option value="USD">USD</option>
                      <option value="INR">INR</option>
                      <option value="EUR">EUR</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      aria-label="Minimum salary"
                      placeholder="Min salary"
                      value={filters.minSalary}
                      onChange={(e) => setFilters((f) => ({ ...f, minSalary: e.target.value }))}
                      className="h-9 min-w-0 flex-1 rounded-md border border-border bg-card px-2.5 text-foreground"
                    />
                  </div>

                  <select
                    aria-label="Date posted filter"
                    value={filters.postedWindow}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        postedWindow: e.target.value as JobFiltersState["postedWindow"],
                      }))
                    }
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  >
                    <option value="all">Any Posted Date</option>
                    <option value="1d">Last 24 hours</option>
                    <option value="3d">Last 3 days</option>
                    <option value="7d">Last 7 days</option>
                  </select>

                  <select
                    aria-label="Application deadline filter"
                    value={filters.deadlineWindow}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        deadlineWindow: e.target.value as JobFiltersState["deadlineWindow"],
                      }))
                    }
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  >
                    <option value="all">Any Deadline</option>
                    <option value="has-deadline">Has Disclosed Deadline</option>
                    <option value="7d">Expiring within 7 days</option>
                  </select>

                  <select
                    aria-label="Job source filter"
                    value={filters.source}
                    onChange={(e) =>
                      setFilters((f) => ({
                        ...f,
                        source: e.target.value as JobFiltersState["source"],
                      }))
                    }
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  >
                    <option value="all">All Sources</option>
                    <option value="LinkedIn">LinkedIn</option>
                    <option value="Telegram">Telegram</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Direct Link">Direct Link</option>
                    <option value="Manual Entry">Manual Entry</option>
                    <option value="Partner Feed">Partner Feed</option>
                  </select>

                  <input
                    type="number"
                    min={0}
                    max={100}
                    aria-label="Minimum match percentage"
                    placeholder="Min Match %"
                    value={filters.minMatch}
                    onChange={(e) => setFilters((f) => ({ ...f, minMatch: e.target.value }))}
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  />

                  <input
                    type="text"
                    aria-label="Work authorization filter"
                    placeholder="Work auth (e.g. India)..."
                    value={filters.workAuth}
                    onChange={(e) => setFilters((f) => ({ ...f, workAuth: e.target.value }))}
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground"
                  />

                  <div className="flex flex-wrap items-center gap-4 sm:col-span-2 md:col-span-3 xl:col-span-5">
                    <label className="inline-flex items-center gap-2 text-foreground-secondary">
                      <input
                        type="checkbox"
                        checked={filters.includeExpired}
                        onChange={(e) =>
                          setFilters((f) => ({ ...f, includeExpired: e.target.checked }))
                        }
                      />
                      Show expired opportunities
                    </label>
                    <label className="inline-flex items-center gap-2 text-foreground-secondary">
                      <input
                        type="checkbox"
                        checked={filters.includeRejected}
                        onChange={(e) =>
                          setFilters((f) => ({ ...f, includeRejected: e.target.checked }))
                        }
                      />
                      Show dismissed opportunities ({rejectedSet.size})
                    </label>
                  </div>
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono font-medium text-foreground">
                    {filteredJobs.length} opportunity result(s)
                  </span>
                  {activeFilterChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.clear}
                      className="inline-flex items-center gap-1 rounded-full border border-active/40 bg-accent-soft px-2.5 py-0.5 text-[11px] font-medium text-accent-secondary"
                    >
                      {chip.label}
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ))}
                  {activeFilterChips.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setFilters(DEFAULT_FILTERS)}
                      className="px-1.5 text-[11px] font-medium text-foreground-muted hover:text-foreground"
                    >
                      Reset all filters
                    </button>
                  )}
                </div>
              </div>
            </Card>

            {filteredJobs.length === 0 ? (
              <Card className="p-8">
                <EmptyState
                  icon={Briefcase}
                  title="No opportunities match your active filters"
                  description="Reset filters, re-enable a job source, or paste a manual job description."
                  actionLabel="Reset all filters"
                  onAction={() => setFilters(DEFAULT_FILTERS)}
                />
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <div
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-1 gap-4 md:grid-cols-2 lg:col-span-6 lg:max-h-[780px] lg:overflow-y-auto lg:pr-1"
                      : "space-y-3 lg:col-span-5 lg:max-h-[780px] lg:overflow-y-auto lg:pr-1"
                  }
                >
                  {filteredJobs.map((job) => {
                    const isSelected = selectedJob?.id === job.id;
                    const isSaved = Boolean(activeBundle.savedJobs[job.id]);
                    const isAccepted = acceptedSet.has(job.id);
                    const isRejected = rejectedSet.has(job.id);

                    return (
                      <Card
                        key={job.id}
                        className={`p-4 transition-colors ${
                          isSelected
                            ? "border-active bg-elevated/90"
                            : "bg-card hover:border-active/70"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex min-w-0 items-start gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-active/40 bg-accent-soft font-display text-xs font-bold text-accent-secondary">
                              {job.companyInitials}
                            </div>
                            <div className="min-w-0">
                              <button
                                type="button"
                                onClick={() => handleSelectJob(job)}
                                className="text-left font-display text-sm font-semibold text-foreground hover:text-accent-secondary"
                              >
                                {job.jobTitle}
                              </button>
                              <p className="text-xs text-foreground-secondary">{job.companyName}</p>
                            </div>
                          </div>

                          {job.matchPercentage !== null ? (
                            <ProgressRing
                              value={job.matchPercentage}
                              size={42}
                              strokeWidth={3.5}
                              tone={job.matchPercentage >= 90 ? "cyan" : "accent"}
                              label={`Match ${job.matchPercentage}%`}
                            />
                          ) : (
                            <Badge variant="neutral">Pending</Badge>
                          )}
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px] text-foreground-muted">
                          <span>{job.location}</span>
                          <span>• {job.workArrangement}</span>
                          <span>• {job.employmentType}</span>
                          <span>• {job.salaryDisplay ?? "Not disclosed"}</span>
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1.5">
                          <Badge variant="neutral">{job.sourcePlatform}</Badge>
                          {job.duplicateSources && job.duplicateSources.length > 1 && (
                            <Badge variant="info">
                              Grouped ({job.duplicateSources.length} sources)
                            </Badge>
                          )}
                          {job.previouslyViewed && <Badge variant="neutral">Viewed</Badge>}
                          {isAccepted && <Badge variant="success">Accepted</Badge>}
                          {job.isExpired && <Badge variant="error">Expired</Badge>}
                          {isRejected && <Badge variant="warning">Dismissed</Badge>}
                          {job.daysUntilDeadline !== null &&
                            job.daysUntilDeadline >= 0 &&
                            job.daysUntilDeadline <= 7 && (
                              <Badge variant="warning">
                                <Clock className="h-3 w-3" aria-hidden="true" />
                                Closes in {job.daysUntilDeadline}d
                              </Badge>
                            )}
                        </div>

                        <div className="mt-2.5 flex flex-wrap gap-1">
                          {job.keywords.slice(0, 4).map((kw) => (
                            <span
                              key={kw}
                              className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] text-foreground-secondary"
                            >
                              {kw}
                            </span>
                          ))}
                        </div>

                        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5 text-xs">
                          <span className="text-[11px] text-foreground-muted">
                            Posted {job.postedDate}
                            {job.deadline ? ` • Due ${job.deadline}` : " • Deadline Not disclosed"}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {isRejected ? (
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => restoreRejectedJob(job.id)}
                              >
                                Restore
                              </Button>
                            ) : (
                              <Button
                                type="button"
                                size="sm"
                                variant={isSaved ? "secondary" : "outline"}
                                disabled={isOffline}
                                onClick={() => {
                                  const savedNow = toggleSave(job.id);
                                  notify({
                                    tone: "info",
                                    title: savedNow
                                      ? "Saved to Saved Jobs"
                                      : "Removed from Saved Jobs",
                                    description: `${job.jobTitle} updated across your workspace.`,
                                  });
                                }}
                              >
                                <Bookmark
                                  className={`h-3.5 w-3.5 ${isSaved ? "text-accent-secondary" : ""}`}
                                  aria-hidden="true"
                                />
                                {isSaved ? "Saved" : "Save"}
                              </Button>
                            )}
                            <Button
                              type="button"
                              size="sm"
                              variant="ghost"
                              onClick={() => handleSelectJob(job)}
                            >
                              View details
                            </Button>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>

                {selectedJob && (
                  <Card
                    className={`hidden p-6 lg:block ${
                      viewMode === "grid" ? "lg:col-span-6" : "lg:col-span-7"
                    }`}
                  >
                    <JobDetailWorkspace
                      job={selectedJob}
                      isSaved={Boolean(activeBundle.savedJobs[selectedJob.id])}
                      isAccepted={acceptedSet.has(selectedJob.id)}
                      isRejected={rejectedSet.has(selectedJob.id)}
                      isOffline={isOffline}
                      onAccept={(job) => openApprovalForJob(job)}
                      onToggleSave={(id) => {
                        const savedNow = toggleSave(id);
                        notify({
                          tone: "info",
                          title: savedNow ? "Saved to Saved Jobs" : "Removed from Saved Jobs",
                        });
                      }}
                      onReject={(id) => {
                        rejectJob(id);
                        notify({
                          tone: "info",
                          title: "Opportunity dismissed",
                          description: "Synchronized across Job Discovery and Matched Jobs.",
                        });
                      }}
                      onReportExpired={(id) => {
                        reportExpired(id);
                        notify({
                          tone: "info",
                          title: "Reported as expired",
                          description: "Generation and approval actions disabled for this posting.",
                        });
                      }}
                    />
                  </Card>
                )}
              </div>
            )}
          </>
        )}
      </div>

      {mobileDetailOpen && selectedJob && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm lg:hidden">
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`Job details for ${selectedJob.jobTitle}`}
            className="flex h-full w-full max-w-lg flex-col bg-card shadow-modal"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3">
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-semibold text-foreground">
                <Sparkles className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                Opportunity Details
              </span>
              <button
                type="button"
                aria-label="Close job detail drawer"
                onClick={() => setMobileDetailOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              <JobDetailWorkspace
                job={selectedJob}
                isSaved={Boolean(activeBundle.savedJobs[selectedJob.id])}
                isAccepted={acceptedSet.has(selectedJob.id)}
                isRejected={rejectedSet.has(selectedJob.id)}
                isOffline={isOffline}
                onAccept={(job) => {
                  setMobileDetailOpen(false);
                  openApprovalForJob(job);
                }}
                onToggleSave={toggleSave}
                onReject={(id) => {
                  rejectJob(id);
                  setMobileDetailOpen(false);
                }}
                onReportExpired={reportExpired}
              />
            </div>
          </aside>
        </div>
      )}

      <SourceManagementDrawer open={sourcesOpen} onClose={() => setSourcesOpen(false)} />
      <ManualJobModal
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        onCreated={(id) => setSelectedJobId(id)}
      />
      <CandidateApprovalDialog />
    </WorkspaceShell>
  );
}
