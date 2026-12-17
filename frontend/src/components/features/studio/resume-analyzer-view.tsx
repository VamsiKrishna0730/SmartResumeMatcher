"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Cpu,
  FileText,
  Flame,
  Lock,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from "lucide-react";

import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { useStudioSession } from "@/components/features/studio/studio-session-context";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import {
  CYCLIC_AI_PROVIDER_ORDER,
  ROASTER_CATEGORIES,
  RESUME_POLICY_CONFIG,
  type RoasterSeverity,
  type StudioScenarioId,
  type StudioWorkspaceBundle,
} from "@/lib/studio/types";

const SEVERITY_ORDER: readonly RoasterSeverity[] = [
  "Critical",
  "High",
  "Medium",
  "Low",
  "Suggestion",
];

function getSeverityBadge(
  severity: RoasterSeverity
): "error" | "warning" | "info" | "neutral" | "accent" {
  switch (severity) {
    case "Critical":
      return "error";
    case "High":
      return "warning";
    case "Medium":
      return "info";
    case "Low":
      return "neutral";
    default:
      return "accent";
  }
}

interface ResumeAnalyzerViewProps {
  initialStudioScenarios: Record<StudioScenarioId, StudioWorkspaceBundle>;
  initialOppScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
}

export function ResumeAnalyzerView({
  initialStudioScenarios,
  initialOppScenarios,
}: ResumeAnalyzerViewProps) {
  const { notify } = useToast();
  const {
    bundle: studioBundle,
    switchScenario,
    selectedResumeId,
    setSelectedResumeId,
    queueRoasterFindingForImprover,
  } = useStudioSession(initialStudioScenarios);
  const oppSession = useOpportunitySession(initialOppScenarios);

  const [severityFilter, setSeverityFilter] = React.useState<"all" | RoasterSeverity>("all");
  const [sectionFilter, setSectionFilter] = React.useState("all");

  const activeStudio = studioBundle ?? initialStudioScenarios.active;
  const activeOpp = oppSession.bundle ?? initialOppScenarios.active;
  const isOffline = activeStudio.connectionState !== "online";

  const selectedResume =
    activeStudio.resumes.find((r) => r.id === selectedResumeId) ?? activeStudio.resumes[0] ?? null;

  const findings = selectedResume?.roasterFindings ?? [];
  const sections = Array.from(new Set(findings.map((f) => f.section)));

  const filteredFindings = findings.filter((item) => {
    if (severityFilter !== "all" && item.severity !== severityFilter) return false;
    if (sectionFilter !== "all" && item.section !== sectionFilter) return false;
    return true;
  });

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(
      s === "offline"
        ? "offline"
        : s === "api-error"
          ? "api-error"
          : s === "pending-validation"
            ? "improvement-required"
            : "active"
    );
  };

  return (
    <WorkspaceShell
      pageTitle="Resume Analyzer & Roaster"
      breadcrumbGroup="Resume Studio"
      candidate={activeOpp.candidate}
      jobs={projectDashboardJobsFromBundle(activeOpp)}
      resumes={activeOpp.resumes}
      notifications={activeOpp.notifications}
      onMarkAllNotificationsRead={oppSession.markAllNotificationsRead}
      onToggleNotificationRead={oppSession.toggleNotificationRead}
      isDevPreview={activeStudio.isIllustrativePreview}
      scenario={
        activeStudio.scenario === "offline"
          ? "offline"
          : activeStudio.scenario === "api-error"
            ? "api-error"
            : "active"
      }
      onScenarioChange={handleShellScenario}
      apiAvailable={activeStudio.connectionState === "online"}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Resume Roaster ≠ External ATS</Badge>
            <span className="text-foreground-secondary">
              Internal Roaster inspects quality without inventing facts. Locked draft quotations and
              rewrites stay hidden before &gt;= 80% external ATS validation.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="analyzer-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="analyzer-scenario"
              value={activeStudio.scenario}
              onChange={(e) => switchScenario(e.target.value as StudioScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Diagnostics</option>
              <option value="roaster-running">Resume Roaster Running</option>
              <option value="improvement-required">Improvement Required</option>
              <option value="empty-resumes">Empty History</option>
              <option value="offline">Offline State</option>
              <option value="api-error">Service Unavailable</option>
            </select>
          </div>
        </div>

        {isOffline && activeStudio.connectionState === "offline" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-lg border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs"
          >
            <WifiOff className="h-4 w-4 text-status-warning" aria-hidden="true" />
            <span>Offline mode active — Roaster queue actions disabled.</span>
          </div>
        )}

        {activeStudio.connectionState === "api-error" ? (
          <ErrorState
            title="Resume Roaster unavailable"
            code="roaster_unavailable"
            message="Unable to load Resume Analyzer diagnostics right now."
            onRetry={() => switchScenario("active")}
          />
        ) : !selectedResume ? (
          <Card className="p-8">
            <EmptyState
              icon={Flame}
              title="No resume selected for Roaster diagnostics"
              description="Generate a draft in Resume Builder or upload an existing resume in Document Manager."
              actionLabel="Open Resume Builder"
              onAction={() => {
                if (typeof window !== "undefined") window.location.assign("/studio/builder");
              }}
            />
          </Card>
        ) : (
          <>
            <Card className="p-5">
              <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 lg:flex-row lg:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Flame className="h-4 w-4 text-status-warning" aria-hidden="true" />
                    <h2 className="font-display text-xl font-bold text-foreground">
                      Resume Roaster Diagnostics
                    </h2>
                    {!selectedResume.releasedContent && (
                      <Badge variant="warning">
                        <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                        Draft Quotations Hidden Pre-Validation
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-foreground-secondary">
                    Target: {selectedResume.targetRole} at {selectedResume.targetCompany} (
                    {selectedResume.currentVersion})
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Select resume for Roaster"
                    value={selectedResume.id}
                    onChange={(e) => setSelectedResumeId(e.target.value)}
                    className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                  >
                    {activeStudio.resumes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.currentVersion})
                      </option>
                    ))}
                  </select>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isOffline}
                    onClick={() =>
                      notify({
                        tone: "info",
                        title: "Reanalysis integration pending",
                        description:
                          "Live Resume Roaster passes activate once cyclic AI providers are connected.",
                      })
                    }
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Reanalyze
                  </Button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
                {SEVERITY_ORDER.map((sev) => (
                  <div
                    key={sev}
                    className="rounded-lg border border-border bg-secondary p-3 text-xs"
                  >
                    <p className="text-[11px] text-foreground-muted">{sev}</p>
                    <p className="mt-0.5 font-display text-xl font-bold tabular-nums text-foreground">
                      {findings.filter((f) => f.severity === sev).length}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-8">
                <Card className="p-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
                    <div>
                      <h3 className="font-display text-base font-semibold text-foreground">
                        Identified Weaknesses &amp; Corrections ({filteredFindings.length})
                      </h3>
                      <p className="text-xs text-foreground-muted">
                        Every improvement is verified against Candidate Career Memory before retry.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <select
                        aria-label="Filter by severity"
                        value={severityFilter}
                        onChange={(e) =>
                          setSeverityFilter(e.target.value as "all" | RoasterSeverity)
                        }
                        className="h-8 rounded-md border border-border bg-secondary px-2 text-foreground"
                      >
                        <option value="all">All Severities</option>
                        {SEVERITY_ORDER.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="Filter by section"
                        value={sectionFilter}
                        onChange={(e) => setSectionFilter(e.target.value)}
                        className="h-8 rounded-md border border-border bg-secondary px-2 text-foreground"
                      >
                        <option value="all">All Sections</option>
                        {sections.map((sec) => (
                          <option key={sec} value={sec}>
                            {sec}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="mt-4 space-y-3">
                    {filteredFindings.length === 0 ? (
                      <div className="rounded-lg border border-status-success/30 bg-status-success/10 p-4 text-xs text-foreground">
                        No open weaknesses matching your current filter for {selectedResume.title}.
                      </div>
                    ) : (
                      filteredFindings.map((finding) => (
                        <div
                          key={finding.id}
                          className="rounded-lg border border-border bg-secondary/75 p-4 text-xs"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Badge variant={getSeverityBadge(finding.severity)}>
                                {finding.severity}
                              </Badge>
                              <Badge variant="neutral">{finding.category}</Badge>
                              <Badge variant="neutral">{finding.section}</Badge>
                            </div>
                            <Badge
                              variant={
                                finding.resolutionStatus === "resolved"
                                  ? "success"
                                  : finding.resolutionStatus === "queued-for-improver"
                                    ? "info"
                                    : "warning"
                              }
                            >
                              {finding.resolutionStatus}
                            </Badge>
                          </div>

                          <p className="mt-2 font-medium text-foreground">
                            {finding.problemDescription}
                          </p>
                          <p className="mt-1 text-foreground-secondary">
                            Recommended correction: {finding.recommendedCorrection}
                          </p>
                          <p className="mt-1 text-[11px] text-foreground-muted">
                            Evidence required: {finding.candidateEvidenceRequirement}
                          </p>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                            <div className="flex items-center gap-2">
                              {finding.requiresCandidateConfirmation && (
                                <Badge variant="warning">
                                  <AlertTriangle className="mr-1 h-3 w-3" aria-hidden="true" />
                                  Candidate confirmation required
                                </Badge>
                              )}
                            </div>

                            <div className="flex items-center gap-2">
                              <Link
                                href="/studio/builder#missing-info"
                                className="text-[11px] font-medium text-accent-secondary hover:underline"
                              >
                                Review Missing Info
                              </Link>
                              {finding.resolutionStatus === "open" && (
                                <Button
                                  type="button"
                                  size="sm"
                                  disabled={isOffline}
                                  onClick={() => {
                                    queueRoasterFindingForImprover(selectedResume.id, finding.id);
                                    notify({
                                      tone: "info",
                                      title: "Queued for AI Resume Improver",
                                      description:
                                        "Corrections will run against Career Memory once AI providers connect.",
                                    });
                                  }}
                                >
                                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                  Request Improvements
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </Card>

                <Card className="p-5">
                  <h3 className="font-display text-base font-semibold text-foreground">
                    18-Point Resume Roaster Coverage Matrix
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {ROASTER_CATEGORIES.map((cat) => (
                      <Badge key={cat} variant="neutral">
                        <CheckCircle2
                          className="mr-1 h-3 w-3 text-accent-cyan"
                          aria-hidden="true"
                        />
                        {cat}
                      </Badge>
                    ))}
                  </div>
                </Card>
              </div>

              <div className="space-y-4 xl:col-span-4">
                <Card className="p-5 text-xs">
                  <div className="flex items-center gap-2">
                    <Cpu className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                    <h3 className="font-display text-base font-semibold text-foreground">
                      AI Resume Improver Pipeline
                    </h3>
                  </div>
                  <p className="mt-1 text-foreground-secondary">
                    Loops Roaster findings through Career Memory factual verification with
                    controlled retries before external ATS submission.
                  </p>

                  <div className="mt-3 rounded-lg border border-border bg-secondary p-3">
                    <p className="font-mono text-[10px] uppercase text-foreground-muted">
                      Confirmed Cyclic Provider Order
                    </p>
                    <p className="mt-1 font-medium text-foreground">
                      {CYCLIC_AI_PROVIDER_ORDER.join(" → ")} → OpenRouter
                    </p>
                    <p className="mt-1.5 text-[11px] text-foreground-muted">
                      Retry budget: {activeStudio.improverRetriesUsed} /{" "}
                      {activeStudio.improverRetryLimit} controlled attempts
                    </p>
                  </div>

                  <div className="mt-3 rounded-lg border border-border bg-secondary p-3">
                    <div className="flex items-center gap-1.5 font-semibold text-foreground">
                      <ShieldCheck className="h-4 w-4 text-status-success" aria-hidden="true" />
                      One-Page Formatting Engine
                    </div>
                    <ul className="mt-1.5 space-y-1 text-[11px] text-foreground-secondary">
                      {RESUME_POLICY_CONFIG.onePageFormattingRules.map((rule) => (
                        <li key={rule}>• {rule}</li>
                      ))}
                    </ul>
                  </div>
                </Card>

                <Card className="p-5 text-xs">
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                    <h3 className="font-display text-base font-semibold text-foreground">
                      Existing Candidate Upload Analysis
                    </h3>
                  </div>
                  {activeStudio.uploadedExistingResumeTitle ? (
                    <div className="mt-3 space-y-2 rounded-lg border border-border bg-secondary p-3">
                      <p className="font-medium text-foreground">
                        {activeStudio.uploadedExistingResumeTitle}
                      </p>
                      <p className="text-[11px] text-foreground-secondary">
                        Candidate-owned existing document may be inspected safely without triggering
                        external ATS submissions.
                      </p>
                      <Link
                        href="/documents"
                        className="inline-flex text-[11px] font-medium text-accent-secondary hover:underline"
                      >
                        Inspect in Document Manager →
                      </Link>
                    </div>
                  ) : (
                    <p className="mt-2 text-foreground-muted">
                      No uploaded existing resume found in Document Manager.
                    </p>
                  )}
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
