"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  RefreshCw,
  ShieldCheck,
  WifiOff,
  XCircle,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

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
import { ProgressRing } from "@/components/ui/progress-ring";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import {
  evaluateResumeRecordEligibility,
  MIN_EXTERNAL_ATS_SCORE,
} from "@/lib/studio/release-eligibility";
import type {
  ExternalAtsStatus,
  StudioScenarioId,
  StudioWorkspaceBundle,
} from "@/lib/studio/types";

function getAtsBadgeVariant(
  status: ExternalAtsStatus
): "success" | "warning" | "error" | "info" | "neutral" {
  switch (status) {
    case "Passed":
      return "success";
    case "Below threshold":
    case "Provider unavailable":
    case "Validation failed":
      return "error";
    case "Revalidation required":
    case "Awaiting candidate consent":
    case "Awaiting configuration":
    case "Rate limited":
      return "warning";
    case "Submitted":
    case "Processing":
      return "info";
    default:
      return "neutral";
  }
}

interface AtsReportsViewProps {
  initialStudioScenarios: Record<StudioScenarioId, StudioWorkspaceBundle>;
  initialOppScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
}

export function AtsReportsView({
  initialStudioScenarios,
  initialOppScenarios,
}: AtsReportsViewProps) {
  const { notify } = useToast();
  const {
    bundle: studioBundle,
    switchScenario,
    selectedResumeId,
    setSelectedResumeId,
    grantExternalAtsConsent,
  } = useStudioSession(initialStudioScenarios);
  const oppSession = useOpportunitySession(initialOppScenarios);

  const activeStudio = studioBundle ?? initialStudioScenarios.active;
  const activeOpp = oppSession.bundle ?? initialOppScenarios.active;
  const isOffline = activeStudio.connectionState !== "online";

  const preferredDefault =
    activeStudio.scenario === "provider-unavailable" ||
    activeStudio.scenario === "awaiting-validation" ||
    activeStudio.scenario === "locked-resume"
      ? "res-linear-v2"
      : activeStudio.scenario === "revalidation-required"
        ? "res-metric-v2"
        : undefined;

  const selectedResume =
    activeStudio.resumes.find((r) => r.id === (preferredDefault ?? selectedResumeId)) ??
    activeStudio.resumes[0] ??
    null;

  const decision = selectedResume ? evaluateResumeRecordEligibility(selectedResume) : null;

  const chartData = (selectedResume?.atsResults ?? []).map((item, idx) => ({
    name: `Provider ${idx + 1}`,
    score: item.score ?? 0,
    hasScore: item.score !== null,
  }));

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(
      s === "offline"
        ? "offline"
        : s === "api-error"
          ? "api-error"
          : s === "pending-validation"
            ? "awaiting-validation"
            : "active"
    );
  };

  return (
    <WorkspaceShell
      pageTitle="External ATS Intelligence"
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
            <Badge variant="accent">Strict External ATS &gt;= {MIN_EXTERNAL_ATS_SCORE}%</Badge>
            <span className="text-foreground-secondary">
              Every configured external website must return &gt;= 80% on the exact same version and
              job. No averaging, no AI estimates, and no submissions without consent.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="ats-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="ats-scenario"
              value={activeStudio.scenario}
              onChange={(e) => switchScenario(e.target.value as StudioScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">All Providers &amp; Mixed Fixtures</option>
              <option value="awaiting-validation">Awaiting External Validation</option>
              <option value="provider-unavailable">Provider Unavailable</option>
              <option value="revalidation-required">Below 80% / Revalidation Required</option>
              <option value="empty-resumes">No Resumes Yet</option>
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
            <span>Offline mode active — ATS consent and retry triggers are disabled.</span>
          </div>
        )}

        {activeStudio.connectionState === "api-error" ? (
          <ErrorState
            title="External ATS telemetry unavailable"
            code="ats_unavailable"
            message="Unable to inspect external validation states right now."
            onRetry={() => switchScenario("active")}
          />
        ) : !selectedResume || !decision ? (
          <Card className="p-8">
            <EmptyState
              icon={ShieldCheck}
              title="No resume validation reports available"
              description="Generate a draft in Resume Builder to inspect per-provider external ATS eligibility."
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
                    <h2 className="font-display text-xl font-bold text-foreground">
                      {selectedResume.title} ({selectedResume.currentVersion})
                    </h2>
                    {decision.eligible ? (
                      <Badge variant="success">
                        <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                        Eligible for Release
                      </Badge>
                    ) : (
                      <Badge variant="error">
                        <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                        Strictly Locked
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-foreground-secondary">
                    Target: {selectedResume.targetRole} at {selectedResume.targetCompany} • Policy
                    Threshold: &gt;= {MIN_EXTERNAL_ATS_SCORE}% on EVERY required external provider
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Inspect resume ATS report"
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

                  {!selectedResume.candidateConsentGiven && (
                    <Button
                      type="button"
                      size="sm"
                      disabled={isOffline}
                      onClick={() => {
                        grantExternalAtsConsent(selectedResume.id);
                        notify({
                          tone: "success",
                          title: "Candidate consent recorded",
                          description:
                            "External submission remains paused until provider URLs and live connectors are configured.",
                        });
                      }}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      Grant Submission Consent
                    </Button>
                  )}
                </div>
              </div>

              {!decision.eligible && (
                <div
                  role="alert"
                  className="mt-4 rounded-lg border border-status-error/35 bg-status-error/10 p-4 text-xs"
                >
                  <p className="flex items-center gap-1.5 font-semibold text-status-error">
                    <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    Release Blocked — Resume Remains Locked
                  </p>
                  <ul className="mt-2 space-y-1 text-foreground-secondary">
                    {decision.reasons.map((reason) => (
                      <li key={reason}>• {reason}</li>
                    ))}
                  </ul>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <Link
                      href="/studio/analyzer"
                      className="font-semibold text-accent-secondary hover:underline"
                    >
                      Open Resume Roaster →
                    </Link>
                    <Link
                      href="/studio/builder#missing-info"
                      className="font-semibold text-accent-cyan hover:underline"
                    >
                      Resolve Missing Info →
                    </Link>
                  </div>
                </div>
              )}
            </Card>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-7">
                {selectedResume.atsResults.map((res) => (
                  <Card key={res.providerId} className="p-5 text-xs">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-display text-sm font-semibold text-foreground">
                            {res.providerLabel}
                          </span>
                          <Badge variant={getAtsBadgeVariant(res.status)}>{res.status}</Badge>
                        </div>
                        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-foreground-muted">
                          <span>Availability: {res.availability}</span>
                          <span>• Submission: {res.submissionStatus}</span>
                          <span>• Version: {res.resumeVersion}</span>
                          <span>• Attempts: {res.attemptCount}</span>
                          <span>• Checked: {res.lastChecked}</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-3">
                        <div className="text-right">
                          <p className="font-mono text-[10px] uppercase text-foreground-muted">
                            Min {res.minRequiredScore}%
                          </p>
                          <p className="text-[11px] text-foreground-secondary">
                            {res.score !== null ? `${res.score}% Genuine` : "No score yet"}
                          </p>
                        </div>
                        {res.score !== null ? (
                          <ProgressRing
                            value={res.score}
                            size={54}
                            strokeWidth={4}
                            tone={res.score >= res.minRequiredScore ? "cyan" : "accent"}
                            label={`External ATS score ${res.score}%`}
                          />
                        ) : (
                          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-border bg-secondary text-foreground-muted">
                            <Clock className="h-4 w-4" aria-hidden="true" />
                          </div>
                        )}
                      </div>
                    </div>

                    {res.failureReason && (
                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-secondary px-3 py-2 text-[11px] text-foreground-secondary">
                        <span className="flex items-center gap-1.5">
                          <AlertTriangle
                            className="h-3.5 w-3.5 shrink-0 text-status-warning"
                            aria-hidden="true"
                          />
                          {res.failureReason}
                        </span>
                        {res.retryStatus && (
                          <Badge variant="neutral">
                            <RefreshCw className="mr-1 h-3 w-3" aria-hidden="true" />
                            {res.retryStatus}
                          </Badge>
                        )}
                      </div>
                    )}
                  </Card>
                ))}
              </div>

              <Card className="p-5 xl:col-span-5">
                <h3 className="font-display text-base font-semibold text-foreground">
                  Provider Threshold Comparison
                </h3>
                <p className="text-xs text-foreground-muted">
                  Mandatory &gt;= 80% threshold line per provider. Scores are never averaged.
                </p>

                <div className="mt-4 h-60 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData} margin={{ top: 12, right: 8, left: -20, bottom: 0 }}>
                      <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                      <XAxis
                        dataKey="name"
                        tick={{ fill: "var(--text-muted)", fontSize: 11 }}
                        axisLine={{ stroke: "var(--border-subtle)" }}
                      />
                      <YAxis
                        domain={[0, 100]}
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
                      <ReferenceLine y={80} stroke="var(--status-warning)" strokeDasharray="4 4" />
                      <Bar
                        dataKey="score"
                        fill="var(--accent-cyan)"
                        radius={[6, 6, 0, 0]}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="mt-4 rounded-lg border border-border bg-secondary p-3.5 text-xs text-foreground-secondary">
                  <p className="font-semibold text-foreground">Strict Policy Guarantees</p>
                  <ul className="mt-1.5 space-y-1 text-[11px]">
                    <li>• Unavailable providers never mark a resume as passed.</li>
                    <li>• Empty provider lists never pass validation.</li>
                    <li>• Any edit or regeneration invalidates prior-version scores cleanly.</li>
                    <li>• No live documents are submitted in this frontend milestone.</li>
                  </ul>
                </div>
              </Card>
            </div>
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
