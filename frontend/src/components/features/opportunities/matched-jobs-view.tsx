"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Columns3,
  Cpu,
  HelpCircle,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Wand2,
  WifiOff,
  X,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import { CandidateApprovalDialog } from "@/components/features/opportunities/candidate-approval-dialog";
import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import {
  computeConfiguredMatchScore,
  DEFAULT_MATCH_WEIGHTS,
} from "@/lib/opportunities/dev-fixtures";
import type {
  MatchWeightConfig,
  OpportunityScenarioId,
  OpportunityWorkspaceBundle,
} from "@/lib/opportunities/types";

const WEIGHT_LABELS: Array<{ key: keyof MatchWeightConfig; label: string }> = [
  { key: "technicalSkills", label: "Technical Skills" },
  { key: "workExperience", label: "Relevant Experience" },
  { key: "projectRelevance", label: "Project Relevance" },
  { key: "education", label: "Education" },
  { key: "roleSimilarity", label: "Job Role Similarity" },
  { key: "locationPreference", label: "Location Preference" },
  { key: "workArrangement", label: "Work Arrangement" },
  { key: "candidatePreferences", label: "Candidate Preferences" },
  { key: "workAuthorization", label: "Work Authorization" },
];

interface MatchedJobsViewProps {
  initialScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
}

export function MatchedJobsView({ initialScenarios }: MatchedJobsViewProps) {
  const { notify } = useToast();
  const {
    bundle,
    switchScenario,
    toggleSave,
    rejectJob,
    openApprovalForJob,
    compareJobIds,
    toggleCompareJob,
    clearCompareJobs,
    markAllNotificationsRead,
    toggleNotificationRead,
  } = useOpportunitySession(initialScenarios);

  const [weights, setWeights] = React.useState<MatchWeightConfig>(DEFAULT_MATCH_WEIGHTS);
  const [showBreakdownConfig, setShowBreakdownConfig] = React.useState(false);
  const [expandedWhyId, setExpandedWhyId] = React.useState<string | null>("job-linear-labs");
  const [showCompareTable, setShowCompareTable] = React.useState(false);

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

  const matchedJobs = React.useMemo(() => {
    return activeBundle.jobs
      .filter((job) => !rejectedSet.has(job.id) && !job.isExpired)
      .map((job) => ({
        job,
        dynamicScore:
          computeConfiguredMatchScore(job.matchBreakdown, weights) ?? job.matchPercentage,
      }))
      .sort((a, b) => (b.dynamicScore ?? -1) - (a.dynamicScore ?? -1));
  }, [activeBundle.jobs, rejectedSet, weights]);

  const totalMatched = matchedJobs.length;
  const strongCount = matchedJobs.filter((m) => (m.dynamicScore ?? 0) >= 85).length;
  const additionalSkillsCount = matchedJobs.filter(
    (m) => m.job.matchCategory === "Needs Additional Skills"
  ).length;
  const newlyMatchedCount = matchedJobs.filter((m) => m.job.isNewlyMatched).length;
  const reviewedCount = matchedJobs.filter((m) => m.job.previouslyViewed).length;

  const distributionData = [
    {
      bucket: "Strong (>=85%)",
      count: strongCount,
    },
    {
      bucket: "Additional Skills",
      count: additionalSkillsCount,
    },
    {
      bucket: "Missing Mandatory",
      count: matchedJobs.filter((m) => m.job.matchCategory === "Missing Mandatory").length,
    },
  ];

  const comparedJobs = matchedJobs.filter((m) => compareJobIds.includes(m.job.id));

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(s === "pending-validation" ? "active" : s);
  };

  return (
    <WorkspaceShell
      pageTitle="Matched Jobs"
      breadcrumbGroup="Opportunities"
      candidate={activeBundle.candidate}
      jobs={projectDashboardJobsFromBundle(activeBundle)}
      resumes={activeBundle.resumes}
      notifications={activeBundle.notifications}
      onMarkAllNotificationsRead={markAllNotificationsRead}
      onToggleNotificationRead={toggleNotificationRead}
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
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Illustrative Matching</Badge>
            <span className="text-foreground-secondary">
              Career match scores reflect profile &amp; memory alignment and remain strictly
              separate from external resume ATS scores.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="matches-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="matches-scenario"
              value={activeBundle.scenario}
              onChange={(e) => switchScenario(e.target.value as OpportunityScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Strong Matches Available</option>
              <option value="new-candidate">No Career Memory</option>
              <option value="incomplete-profile">Incomplete Profile</option>
              <option value="missing-mandatory">Missing Mandatory Qualifications</option>
              <option value="analysis-pending">Matching Analysis Pending</option>
              <option value="offline">Offline State</option>
              <option value="api-error">Service Unavailable</option>
            </select>
          </div>
        </div>

        {isOffline && activeBundle.connectionState === "offline" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-lg border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs"
          >
            <WifiOff className="h-4 w-4 text-status-warning" aria-hidden="true" />
            <span>Offline mode active — displaying cached matching insights.</span>
          </div>
        )}

        {activeBundle.connectionState === "api-error" ? (
          <ErrorState
            title="Matching engine unavailable"
            code="matching_unavailable"
            message="Unable to load candidate match breakdowns right now."
            onRetry={() => switchScenario("active")}
          />
        ) : !activeBundle.hasCareerMemory ? (
          <Card className="p-8">
            <EmptyState
              icon={Cpu}
              title="Build Career Memory to unlock job matching"
              description="Complete your profile and confirm Career Memory records so MINI can compute explainable role matches."
              actionLabel="Go to Career Memory"
              onAction={() => {
                if (typeof window !== "undefined") window.location.assign("/memory");
              }}
            />
          </Card>
        ) : (
          <>
            {activeBundle.profileCompletion < 60 && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-status-warning/40 bg-status-warning/10 p-4 text-xs"
              >
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-status-warning" aria-hidden="true" />
                  <span>
                    Profile completion is {activeBundle.profileCompletion}%. Add skills and projects
                    to improve match precision.
                  </span>
                </div>
                <Link
                  href="/profile"
                  className="font-semibold text-accent-secondary hover:underline"
                >
                  Complete My Profile →
                </Link>
              </div>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Card className="p-4">
                <p className="text-[11px] font-medium text-foreground-muted">Total Matched Jobs</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {totalMatched}
                </p>
                <p className="text-[11px] text-foreground-secondary">Active non-expired roles</p>
              </Card>
              <Card className="p-4">
                <p className="text-[11px] font-medium text-foreground-muted">Strong Matches</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-status-success">
                  {strongCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">85%+ configured alignment</p>
              </Card>
              <Card className="p-4">
                <p className="text-[11px] font-medium text-foreground-muted">Additional Skills</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-status-warning">
                  {additionalSkillsCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">Clarify or review gaps</p>
              </Card>
              <Card className="p-4">
                <p className="text-[11px] font-medium text-foreground-muted">Newly Matched</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-accent-cyan">
                  {newlyMatchedCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">Recent snapshot additions</p>
              </Card>
              <Card className="p-4">
                <p className="text-[11px] font-medium text-foreground-muted">Previously Reviewed</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {reviewedCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">Inspected in session</p>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <Card className="p-5 xl:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base font-semibold text-foreground">
                      Match Distribution
                    </h2>
                    <p className="text-xs text-foreground-muted">
                      Illustrative breakdown across current opportunities
                    </p>
                  </div>
                  <Badge variant="neutral">Career Match ≠ ATS</Badge>
                </div>

                <div className="mt-4 h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={distributionData}
                      margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                    >
                      <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="bucket"
                        tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                        axisLine={{ stroke: "var(--border-subtle)" }}
                      />
                      <YAxis
                        allowDecimals={false}
                        tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                        axisLine={{ stroke: "var(--border-subtle)" }}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "var(--bg-card)",
                          borderColor: "var(--border-subtle)",
                          borderRadius: "8px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar
                        dataKey="count"
                        fill="var(--accent-secondary)"
                        radius={[6, 6, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </Card>

              <Card className="p-5 xl:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <SlidersHorizontal
                        className="h-4 w-4 text-accent-secondary"
                        aria-hidden="true"
                      />
                      <h2 className="font-display text-base font-semibold text-foreground">
                        Configurable Match Score Breakdown
                      </h2>
                    </div>
                    <p className="text-xs text-foreground-muted">
                      Experimental weight preview across 9 dimensions. Final backend weights remain
                      configurable.
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setShowBreakdownConfig((v) => !v)}
                    >
                      {showBreakdownConfig ? "Hide Weights" : "Configure Weights"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setWeights(DEFAULT_MATCH_WEIGHTS)}
                    >
                      Reset
                    </Button>
                  </div>
                </div>

                {showBreakdownConfig ? (
                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                    {WEIGHT_LABELS.map((item) => (
                      <div
                        key={item.key}
                        className="rounded-lg border border-border bg-secondary p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <label
                            htmlFor={`weight-${item.key}`}
                            className="font-medium text-foreground"
                          >
                            {item.label}
                          </label>
                          <span className="font-mono text-accent-cyan">{weights[item.key]}</span>
                        </div>
                        <input
                          id={`weight-${item.key}`}
                          type="range"
                          min={0}
                          max={50}
                          value={weights[item.key]}
                          onChange={(e) =>
                            setWeights((prev) => ({
                              ...prev,
                              [item.key]: Number(e.target.value),
                            }))
                          }
                          className="mt-1.5 w-full accent-violet-500"
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
                    <div className="grid grid-cols-2 gap-2 text-xs md:col-span-7">
                      {WEIGHT_LABELS.map((item) => (
                        <div
                          key={item.key}
                          className="flex items-center justify-between rounded-md border border-border bg-secondary px-3 py-2"
                        >
                          <span className="truncate text-foreground-secondary">{item.label}</span>
                          <span className="font-mono font-semibold text-foreground">
                            {weights[item.key]}%
                          </span>
                        </div>
                      ))}
                    </div>
                    <div className="h-48 md:col-span-5" aria-label="Skill gap radar comparison">
                      <ResponsiveContainer width="100%" height="100%">
                        <RadarChart
                          outerRadius="60%"
                          margin={{ top: 10, right: 28, bottom: 10, left: 28 }}
                          data={[
                            {
                              area: "Skills",
                              current: Math.min(100, (matchedJobs[0]?.dynamicScore ?? 80) + 2),
                              target: 90,
                            },
                            { area: "Experience", current: 82, target: 85 },
                            { area: "Projects", current: 90, target: 85 },
                            { area: "Location", current: 95, target: 90 },
                            { area: "Domain", current: 78, target: 85 },
                          ]}
                        >
                          <PolarGrid stroke="var(--border-subtle)" />
                          <PolarAngleAxis
                            dataKey="area"
                            tick={{ fill: "var(--text-muted)", fontSize: 10 }}
                          />
                          <Radar
                            name="Current"
                            dataKey="current"
                            stroke="var(--accent-secondary)"
                            fill="var(--accent-secondary)"
                            fillOpacity={0.28}
                            isAnimationActive={false}
                          />
                          <Radar
                            name="Target"
                            dataKey="target"
                            stroke="var(--accent-cyan)"
                            fill="var(--accent-cyan)"
                            fillOpacity={0.14}
                            isAnimationActive={false}
                          />
                          <Legend wrapperStyle={{ fontSize: "10px" }} />
                        </RadarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </Card>
            </div>

            {compareJobIds.length > 0 && (
              <Card className="border-active bg-elevated/80 p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Scale className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                    <span className="font-semibold text-foreground">
                      Compare Selected ({compareJobIds.length}/3):
                    </span>
                    {comparedJobs.map(({ job }) => (
                      <Badge key={job.id} variant="accent">
                        {job.companyName} — {job.jobTitle}
                      </Badge>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <Button type="button" size="sm" onClick={() => setShowCompareTable((v) => !v)}>
                      <Columns3 className="h-3.5 w-3.5" aria-hidden="true" />
                      {showCompareTable ? "Hide Comparison" : "Compare Side-by-Side"}
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={clearCompareJobs}>
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      Clear
                    </Button>
                  </div>
                </div>

                {showCompareTable && comparedJobs.length > 0 && (
                  <div className="mt-4 overflow-x-auto rounded-lg border border-border bg-card">
                    <table className="w-full min-w-[680px] text-left text-xs">
                      <thead className="border-b border-border bg-secondary text-foreground-muted">
                        <tr>
                          <th className="px-3 py-2.5 font-medium">Attribute</th>
                          {comparedJobs.map(({ job }) => (
                            <th key={job.id} className="px-3 py-2.5 font-semibold text-foreground">
                              {job.jobTitle} ({job.companyName})
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {[
                          {
                            label: "Company",
                            get: (j: (typeof comparedJobs)[number]) => j.job.companyName,
                          },
                          {
                            label: "Location",
                            get: (j: (typeof comparedJobs)[number]) => j.job.location,
                          },
                          {
                            label: "Salary",
                            get: (j: (typeof comparedJobs)[number]) =>
                              j.job.salaryDisplay ?? "Not disclosed",
                          },
                          {
                            label: "Work Arrangement",
                            get: (j: (typeof comparedJobs)[number]) => j.job.workArrangement,
                          },
                          {
                            label: "Experience",
                            get: (j: (typeof comparedJobs)[number]) =>
                              j.job.minExperienceYears === null
                                ? j.job.experienceLevel
                                : `${j.job.minExperienceYears}+ yrs`,
                          },
                          {
                            label: "Required Skills",
                            get: (j: (typeof comparedJobs)[number]) => j.job.keywords.join(", "),
                          },
                          {
                            label: "Matching Skills",
                            get: (j: (typeof comparedJobs)[number]) =>
                              j.job.matchingSkills.join(", ") || "Pending",
                          },
                          {
                            label: "Missing Skills",
                            get: (j: (typeof comparedJobs)[number]) =>
                              j.job.missingSkills.join(", ") || "None",
                          },
                          {
                            label: "Career Match Score",
                            get: (j: (typeof comparedJobs)[number]) =>
                              j.dynamicScore !== null ? `${j.dynamicScore}%` : "Analysis pending",
                          },
                          {
                            label: "Deadline",
                            get: (j: (typeof comparedJobs)[number]) =>
                              j.job.deadline ?? "Not disclosed",
                          },
                          {
                            label: "Application Source",
                            get: (j: (typeof comparedJobs)[number]) => j.job.sourcePlatform,
                          },
                        ].map((row) => (
                          <tr key={row.label}>
                            <td className="bg-secondary/40 px-3 py-2 font-medium text-foreground-muted">
                              {row.label}
                            </td>
                            {comparedJobs.map((item) => (
                              <td
                                key={`${row.label}-${item.job.id}`}
                                className="px-3 py-2 text-foreground-secondary"
                              >
                                {row.get(item)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            )}

            {activeBundle.matchingAnalysisStatus === "pending" && (
              <div
                role="status"
                className="rounded-lg border border-status-info/40 bg-status-info/10 p-4 text-xs text-foreground"
              >
                Matching analysis is queued against updated Career Memory records. Percentage scores
                will populate once backend AI analysis finishes.
              </div>
            )}

            {matchedJobs.length === 0 ? (
              <Card className="p-8">
                <EmptyState
                  icon={Sparkles}
                  title="No active matched roles in this scenario"
                  description="Adjust filters in Job Discovery or review missing profile requirements."
                />
              </Card>
            ) : (
              <div className="space-y-4">
                {matchedJobs.map(({ job, dynamicScore }, index) => {
                  const isExpanded = expandedWhyId === job.id;
                  const isSaved = Boolean(activeBundle.savedJobs[job.id]);
                  const isAccepted = acceptedSet.has(job.id);
                  const isCompared = compareJobIds.includes(job.id);
                  const isSpotlight = index === 0;

                  return (
                    <Card
                      key={job.id}
                      className={`p-5 ${
                        isSpotlight
                          ? "border-active/45 bg-gradient-to-br from-accent-soft/55 via-card to-status-success/5"
                          : ""
                      }`}
                    >
                      <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-active/40 bg-accent-soft font-display text-xs font-bold text-accent-secondary">
                              {job.companyInitials}
                            </div>
                            <div>
                              <h3 className="font-display text-base font-bold text-foreground">
                                {job.jobTitle}
                              </h3>
                              <p className="text-xs text-foreground-secondary">
                                {job.companyName} • {job.location} • {job.workArrangement} •{" "}
                                {job.sourcePlatform}
                              </p>
                            </div>
                            <Badge
                              variant={
                                job.matchCategory === "Strong Match"
                                  ? "success"
                                  : job.matchCategory === "Missing Mandatory"
                                    ? "error"
                                    : "warning"
                              }
                            >
                              {job.matchCategory}
                            </Badge>
                            {isAccepted && <Badge variant="accent">Accepted</Badge>}
                          </div>

                          <p className="text-xs leading-relaxed text-foreground-secondary">
                            {job.matchExplanation}
                          </p>

                          <div className="flex flex-wrap gap-1.5 text-[11px]">
                            {job.matchingSkills.map((s) => (
                              <Badge key={s} variant="success">
                                {s}
                              </Badge>
                            ))}
                            {job.missingSkills.map((s) => (
                              <Badge key={s} variant="warning">
                                Missing skill: {s}
                              </Badge>
                            ))}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-4 self-start">
                          <div className="text-right text-xs">
                            <p className="font-mono text-[10px] uppercase text-foreground-muted">
                              Career Match
                            </p>
                            <p className="text-[11px] text-foreground-secondary">
                              {job.salaryDisplay ?? "Salary Not disclosed"}
                            </p>
                          </div>
                          {dynamicScore !== null ? (
                            <ProgressRing
                              value={dynamicScore}
                              size={56}
                              strokeWidth={4}
                              tone={dynamicScore >= 85 ? "cyan" : "accent"}
                              label={`Configured career match ${dynamicScore}%`}
                            />
                          ) : (
                            <Badge variant="neutral">Pending</Badge>
                          )}
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-border bg-secondary/75 p-4 text-xs md:grid-cols-2 lg:grid-cols-4">
                          <div>
                            <p className="flex items-center gap-1.5 font-semibold text-foreground">
                              <CheckCircle2
                                className="h-3.5 w-3.5 text-status-success"
                                aria-hidden="true"
                              />
                              Relevant Skills &amp; Roles
                            </p>
                            <ul className="mt-1.5 space-y-1 text-foreground-secondary">
                              {job.relevantExperience.map((e) => (
                                <li key={e}>• {e}</li>
                              ))}
                              {job.relevantProjects.map((p) => (
                                <li key={p}>• Project: {p}</li>
                              ))}
                              {job.relevantExperience.length === 0 &&
                                job.relevantProjects.length === 0 && (
                                  <li className="text-foreground-muted">No matched history yet.</li>
                                )}
                            </ul>
                          </div>

                          <div>
                            <p className="flex items-center gap-1.5 font-semibold text-foreground">
                              <AlertTriangle
                                className="h-3.5 w-3.5 text-status-warning"
                                aria-hidden="true"
                              />
                              Missing Skills
                            </p>
                            <ul className="mt-1.5 space-y-1 text-foreground-secondary">
                              {job.missingSkills.length === 0 ? (
                                <li>All listed role skills are covered.</li>
                              ) : (
                                job.missingSkills.map((s) => <li key={s}>• {s}</li>)
                              )}
                            </ul>
                          </div>

                          <div>
                            <p className="flex items-center gap-1.5 font-semibold text-foreground">
                              <HelpCircle
                                className="h-3.5 w-3.5 text-accent-cyan"
                                aria-hidden="true"
                              />
                              Needs Clarification (Not Lack of Skill)
                            </p>
                            <ul className="mt-1.5 space-y-1 text-foreground-secondary">
                              {job.missingInformation.length === 0 ? (
                                <li>No missing profile clarifications flagged.</li>
                              ) : (
                                job.missingInformation.map((info) => <li key={info}>• {info}</li>)
                              )}
                            </ul>
                          </div>

                          <div>
                            <p className="flex items-center gap-1.5 font-semibold text-foreground">
                              <AlertTriangle
                                className="h-3.5 w-3.5 text-status-error"
                                aria-hidden="true"
                              />
                              Unmet Mandatory
                            </p>
                            <ul className="mt-1.5 space-y-1 text-foreground-secondary">
                              {job.unmetMandatoryRequirements.length === 0 ? (
                                <li>No mandatory exclusions identified.</li>
                              ) : (
                                job.unmetMandatoryRequirements.map((req) => (
                                  <li key={req} className="text-status-error">
                                    • {req}
                                  </li>
                                ))
                              )}
                            </ul>
                          </div>
                        </div>
                      )}

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setExpandedWhyId(isExpanded ? null : job.id)}
                          >
                            {isExpanded ? (
                              <>
                                Hide Why This Matches
                                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                              </>
                            ) : (
                              <>
                                Why This Job Matches
                                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                              </>
                            )}
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant={isCompared ? "secondary" : "outline"}
                            onClick={() => {
                              const res = toggleCompareJob(job.id);
                              if (res.limitReached) {
                                notify({
                                  tone: "info",
                                  title: "Comparison limit reached",
                                  description: "You can compare up to 3 jobs side-by-side.",
                                });
                              } else if (res.added) {
                                setShowCompareTable(true);
                              }
                            }}
                          >
                            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
                            {isCompared ? "Selected for Compare" : "Compare"}
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant={isSaved ? "secondary" : "ghost"}
                            disabled={isOffline}
                            onClick={() => toggleSave(job.id)}
                          >
                            <Bookmark
                              className={`h-3.5 w-3.5 ${isSaved ? "text-accent-secondary" : ""}`}
                              aria-hidden="true"
                            />
                            {isSaved ? "Saved" : "Save"}
                          </Button>

                          <Button
                            type="button"
                            size="sm"
                            variant="ghost"
                            disabled={isOffline}
                            onClick={() => {
                              rejectJob(job.id);
                              notify({
                                tone: "info",
                                title: "Recommendation dismissed",
                              });
                            }}
                          >
                            Dismiss
                          </Button>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          {!isOffline && (
                            <Link
                              href={`/apply-agent?job=${job.id}`}
                              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-active/40 bg-accent-soft px-3 text-xs font-semibold text-accent-secondary transition-colors hover:border-active"
                            >
                              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                              Prepare Application
                            </Link>
                          )}
                          <Button
                            type="button"
                            size="sm"
                            disabled={isOffline}
                            onClick={() => openApprovalForJob(job)}
                          >
                            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                            {isAccepted ? "Accepted (View Workflow)" : "Accept and generate resume"}
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>
      <CandidateApprovalDialog />
    </WorkspaceShell>
  );
}
