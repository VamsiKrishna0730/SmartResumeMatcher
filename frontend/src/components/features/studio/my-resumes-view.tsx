"use client";

import * as React from "react";
import Link from "next/link";
import {
  Clock,
  Download,
  FileEdit,
  FileText,
  History,
  LayoutGrid,
  List,
  Lock,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from "lucide-react";

import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { useStudioSession } from "@/components/features/studio/studio-session-context";
import { ValidatedResumeEditor } from "@/components/features/studio/validated-resume-editor";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { DashboardScenarioId, ResumeValidationStatus } from "@/lib/dashboard/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import { canOpenValidatedEditor, canReleaseResumeRecord } from "@/lib/studio/release-eligibility";
import type {
  ResumeTypeId,
  StudioResumeRecord,
  StudioScenarioId,
  StudioWorkspaceBundle,
} from "@/lib/studio/types";

function getStatusVariant(
  status: ResumeValidationStatus
): "success" | "warning" | "error" | "info" | "neutral" {
  switch (status) {
    case "Validated":
    case "Ready to download":
      return "success";
    case "Validation failed":
    case "Validation unavailable":
      return "error";
    case "Awaiting external validation":
      return "warning";
    case "Generating":
    case "Analyzing":
    case "Improving":
      return "info";
    default:
      return "neutral";
  }
}

interface MyResumesViewProps {
  initialStudioScenarios: Record<StudioScenarioId, StudioWorkspaceBundle>;
  initialOppScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
}

export function MyResumesView({ initialStudioScenarios, initialOppScenarios }: MyResumesViewProps) {
  const { notify } = useToast();
  const {
    bundle: studioBundle,
    switchScenario,
    createEditedVersionInSession,
    requestRegenerationInSession,
    restorePreviousValidatedVersion,
  } = useStudioSession(initialStudioScenarios);
  const oppSession = useOpportunitySession(initialOppScenarios);

  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [search, setSearch] = React.useState("");
  const [companyFilter, setCompanyFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState<"all" | ResumeValidationStatus>("all");
  const [typeFilter, setTypeFilter] = React.useState<"all" | ResumeTypeId>("all");
  const [editorResumeId, setEditorResumeId] = React.useState<string | null>(null);
  const [historyResume, setHistoryResume] = React.useState<StudioResumeRecord | null>(null);

  const activeStudio = studioBundle ?? initialStudioScenarios.active;
  const activeOpp = oppSession.bundle ?? initialOppScenarios.active;
  const isOffline = activeStudio.connectionState !== "online";

  const companies = Array.from(new Set(activeStudio.resumes.map((r) => r.targetCompany)));

  const filteredResumes = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeStudio.resumes.filter((r) => {
      if (companyFilter !== "all" && r.targetCompany !== companyFilter) return false;
      if (statusFilter !== "all" && r.validationStatus !== statusFilter) return false;
      if (typeFilter !== "all" && r.resumeType !== typeFilter) return false;
      if (q) {
        const hay = `${r.title} ${r.targetCompany} ${r.targetRole} ${r.resumeType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeStudio.resumes, companyFilter, search, statusFilter, typeFilter]);

  const editorResume = activeStudio.resumes.find((r) => r.id === editorResumeId) ?? null;

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(
      s === "offline"
        ? "offline"
        : s === "api-error"
          ? "api-error"
          : s === "pending-validation"
            ? "locked-resume"
            : "active"
    );
  };

  return (
    <WorkspaceShell
      pageTitle="My Resumes"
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
      externalOverlayOpen={Boolean(editorResume || historyResume)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Strict Release Gate</Badge>
            <span className="text-foreground-secondary">
              Locked drafts show metadata only — zero draft text or preview thumbnails appear until
              external ATS validation passes &gt;= 80%.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="resumes-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="resumes-scenario"
              value={activeStudio.scenario}
              onChange={(e) => switchScenario(e.target.value as StudioScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Mixed Validated &amp; Locked</option>
              <option value="empty-resumes">Empty Resume History</option>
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
            <span>Offline mode active — editing and regeneration triggers disabled.</span>
          </div>
        )}

        {activeStudio.connectionState === "api-error" ? (
          <ErrorState
            title="Resume library unavailable"
            code="resumes_unavailable"
            message="Unable to retrieve candidate resume records right now."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <Card className="p-5">
            <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 lg:flex-row lg:items-center">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-foreground-muted"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    aria-label="Search my resumes"
                    placeholder="Search title, company, role..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="h-9 w-52 rounded-md border border-border bg-secondary pl-8 pr-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                  />
                </div>

                <select
                  aria-label="Filter by company"
                  value={companyFilter}
                  onChange={(e) => setCompanyFilter(e.target.value)}
                  className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                >
                  <option value="all">All Companies</option>
                  {companies.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Filter by validation status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as "all" | ResumeValidationStatus)
                  }
                  className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                >
                  <option value="all">All Validation Statuses</option>
                  <option value="Ready to download">Ready to download</option>
                  <option value="Awaiting external validation">Awaiting external validation</option>
                  <option value="Improving">Improving</option>
                  <option value="Generating">Generating</option>
                </select>

                <select
                  aria-label="Filter by resume type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as "all" | ResumeTypeId)}
                  className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                >
                  <option value="all">All Resume Types</option>
                  <option value="experienced">Experienced</option>
                  <option value="fresher">Fresher</option>
                  <option value="job-specific">Job-Specific</option>
                  <option value="career-transition">Career Transition</option>
                  <option value="internship">Internship</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  href="/studio/builder"
                  className="inline-flex h-9 items-center gap-1.5 rounded-md bg-accent-primary px-3 text-xs font-medium text-accent-foreground"
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  New in Builder
                </Link>
                <div className="flex rounded-md border border-border bg-secondary p-0.5">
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
                  <button
                    type="button"
                    aria-label="List view"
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
                </div>
              </div>
            </div>

            {filteredResumes.length === 0 ? (
              <div className="pt-6">
                <EmptyState
                  icon={FileText}
                  title="No resumes found in library"
                  description="Accept an opportunity and queue a resume in AI Resume Studio."
                  actionLabel="Open Resume Builder"
                  onAction={() => {
                    if (typeof window !== "undefined") window.location.assign("/studio/builder");
                  }}
                />
              </div>
            ) : viewMode === "grid" ? (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredResumes.map((res) => {
                  const released = canReleaseResumeRecord(res);
                  const editorAllowed = canOpenValidatedEditor(res);
                  return (
                    <Card
                      key={res.id}
                      className="flex flex-col justify-between bg-secondary/75 p-5 text-xs"
                    >
                      <div className="space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge variant={getStatusVariant(res.validationStatus)}>
                            {res.validationStatus}
                          </Badge>
                          <span className="rounded bg-card px-2 py-0.5 font-mono text-[11px] text-foreground-muted">
                            {res.currentVersion} • {res.resumeType}
                          </span>
                        </div>

                        <div>
                          <h2 className="font-display text-base font-bold text-foreground">
                            {res.title}
                          </h2>
                          <p className="mt-0.5 text-foreground-secondary">
                            {res.targetRole} • {res.targetCompany}
                          </p>
                          <p className="mt-1 text-[11px] text-foreground-muted">
                            Created {res.createdAt} • Updated {res.updatedAt}
                          </p>
                        </div>

                        {released ? (
                          <div className="rounded-lg border border-status-success/35 bg-card p-3">
                            <p className="flex items-center gap-1.5 font-semibold text-status-success">
                              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                              Released Validated Thumbnail ({res.releasedContent?.pageFormat})
                            </p>
                            <p className="mt-1 line-clamp-2 text-[11px] text-foreground-secondary">
                              {res.releasedContent?.summary}
                            </p>
                          </div>
                        ) : (
                          <div className="rounded-lg border border-border bg-card/85 p-3">
                            <p className="flex items-center gap-1.5 font-semibold text-status-warning">
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                              Locked Draft — Metadata Only
                            </p>
                            <p className="mt-1 text-[11px] text-foreground-muted">
                              {res.unresolvedPlaceholders.length > 0
                                ? `Missing info pending: ${res.unresolvedPlaceholders.join(", ")}`
                                : "Preview & download hidden until all required external ATS checks >= 80%."}
                            </p>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                        <div className="flex flex-wrap gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            disabled={!editorAllowed || isOffline}
                            onClick={() => setEditorResumeId(res.id)}
                          >
                            <FileEdit className="h-3.5 w-3.5" aria-hidden="true" />
                            {released
                              ? "Open Editor"
                              : editorAllowed
                                ? "Open Prior Validated"
                                : "Locked"}
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setHistoryResume(res)}
                          >
                            <History className="h-3.5 w-3.5" aria-hidden="true" />
                            Versions ({res.versions.length})
                          </Button>
                        </div>

                        {released ? (
                          <Button
                            type="button"
                            size="icon"
                            variant="ghost"
                            aria-label={`Download ${res.title}`}
                            onClick={() =>
                              notify({
                                tone: "info",
                                title: "Export service integration pending",
                                description:
                                  "Server-side validated PDF/DOCX export unlocks in backend document milestone.",
                              })
                            }
                          >
                            <Download className="h-4 w-4 text-accent-cyan" />
                          </Button>
                        ) : (
                          <Link
                            href="/studio/ats-reports"
                            className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-secondary hover:underline"
                          >
                            <Clock className="h-3 w-3" aria-hidden="true" />
                            ATS Status
                          </Link>
                        )}
                      </div>
                    </Card>
                  );
                })}
              </div>
            ) : (
              <div className="mt-5 overflow-x-auto rounded-lg border border-border">
                <table className="w-full min-w-[780px] text-left text-xs">
                  <thead className="border-b border-border bg-secondary text-foreground-muted">
                    <tr>
                      <th className="px-3 py-2.5 font-medium">Resume &amp; Target</th>
                      <th className="px-3 py-2.5 font-medium">Type</th>
                      <th className="px-3 py-2.5 font-medium">Version</th>
                      <th className="px-3 py-2.5 font-medium">Validation Status</th>
                      <th className="px-3 py-2.5 font-medium">Updated</th>
                      <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredResumes.map((res) => {
                      const editorAllowed = canOpenValidatedEditor(res);
                      return (
                        <tr key={res.id} className="hover:bg-secondary/60">
                          <td className="px-3 py-3">
                            <p className="font-semibold text-foreground">{res.title}</p>
                            <p className="text-[11px] text-foreground-muted">
                              {res.targetRole} • {res.targetCompany}
                            </p>
                          </td>
                          <td className="px-3 py-3 capitalize text-foreground-secondary">
                            {res.resumeType}
                          </td>
                          <td className="px-3 py-3 font-mono">{res.currentVersion}</td>
                          <td className="px-3 py-3">
                            <Badge variant={getStatusVariant(res.validationStatus)}>
                              {res.validationStatus}
                            </Badge>
                          </td>
                          <td className="px-3 py-3 text-foreground-muted">{res.updatedAt}</td>
                          <td className="px-3 py-3 text-right">
                            <div className="flex justify-end gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                disabled={!editorAllowed || isOffline}
                                onClick={() => setEditorResumeId(res.id)}
                              >
                                {editorAllowed ? "Open Editor" : "Locked"}
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setHistoryResume(res)}
                              >
                                History
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        )}
      </div>

      <ValidatedResumeEditor
        resume={editorResume}
        onClose={() => setEditorResumeId(null)}
        onCommitEditAsPending={createEditedVersionInSession}
        onRequestRegeneration={requestRegenerationInSession}
        onRestoreVersion={restorePreviousValidatedVersion}
      />

      <Dialog open={Boolean(historyResume)} onOpenChange={() => setHistoryResume(null)}>
        <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Version History — {historyResume?.title}</DialogTitle>
            <DialogDescription>
              Previous validated versions stay independently preserved. Edits and regenerations
              never inherit prior external ATS scores.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-3 text-xs">
            {historyResume?.versions.map((ver) => (
              <div
                key={ver.versionNumber}
                className="rounded-lg border border-border bg-secondary p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-foreground">
                      {ver.versionNumber}
                    </span>
                    <Badge variant={ver.releasedContent ? "success" : "warning"}>
                      {ver.releasedContent ? "Externally Validated" : ver.validationStatus}
                    </Badge>
                    {ver.previousVersionRef && (
                      <span className="text-[11px] text-foreground-muted">
                        from {ver.previousVersionRef}
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-foreground-muted">{ver.createdAt}</span>
                </div>

                <p className="mt-1.5 text-foreground-secondary">{ver.modificationReason}</p>
                <p className="mt-1 text-[11px] text-foreground-muted">
                  Approval: {ver.candidateApprovalStatus} • External Validation:{" "}
                  {ver.externalValidationSummary ?? "None (locked until >= 80%)"}
                </p>

                {ver.releasedContent && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      disabled={isOffline}
                      onClick={() => {
                        setHistoryResume(null);
                        setEditorResumeId(historyResume.id);
                      }}
                    >
                      Open Validated Baseline
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={isOffline}
                      onClick={() => {
                        requestRegenerationInSession(
                          historyResume.id,
                          `Regenerated branch from ${ver.versionNumber}`
                        );
                        setHistoryResume(null);
                        notify({
                          tone: "info",
                          title: "New pending version queued",
                          description: "Requires fresh >= 80% external ATS validation.",
                        });
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      Create Pending Regeneration
                    </Button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </WorkspaceShell>
  );
}
