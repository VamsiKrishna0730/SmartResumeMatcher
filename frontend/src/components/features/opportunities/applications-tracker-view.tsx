"use client";

import * as React from "react";
import {
  AlertTriangle,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  Columns3,
  ExternalLink,
  FolderKanban,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Table2,
  WifiOff,
  X,
} from "lucide-react";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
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
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import {
  APPLICATION_STATUS_ORDER,
  type ApplicationStatus,
  type CandidateApplicationRecord,
  type OpportunityScenarioId,
  type OpportunityWorkspaceBundle,
} from "@/lib/opportunities/types";

const SENSITIVE_STATUSES: ReadonlySet<ApplicationStatus> = new Set([
  "Rejected",
  "Withdrawn",
  "Offered",
]);

function getStatusBadgeVariant(
  status: ApplicationStatus
): "success" | "warning" | "error" | "info" | "accent" | "neutral" {
  switch (status) {
    case "Offered":
    case "Resume ready":
    case "Shortlisted":
      return "success";
    case "Rejected":
    case "Withdrawn":
      return "error";
    case "ATS validation pending":
    case "Resume generation pending":
      return "warning";
    case "Interview scheduled":
    case "Under review":
    case "Applied":
      return "info";
    case "Accepted":
    case "Ready to apply":
      return "accent";
    default:
      return "neutral";
  }
}

interface ApplicationsTrackerViewProps {
  initialScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
}

export function ApplicationsTrackerView({ initialScenarios }: ApplicationsTrackerViewProps) {
  const { notify } = useToast();
  const {
    bundle,
    switchScenario,
    updateApplicationStatus,
    addFollowUp,
    toggleFollowUp,
    updateApplicationNotes,
    markAllNotificationsRead,
    toggleNotificationRead,
  } = useOpportunitySession(initialScenarios);

  const [tab, setTab] = React.useState<"kanban" | "table" | "analytics">("kanban");
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState<"all" | ApplicationStatus>("all");
  const [page, setPage] = React.useState(1);
  const pageSize = 5;

  const [selectedAppId, setSelectedAppId] = React.useState<string | null>(null);
  const [notesDraft, setNotesDraft] = React.useState("");
  const [followUpTitle, setFollowUpTitle] = React.useState("");
  const [followUpDate, setFollowUpDate] = React.useState("2026-12-22");
  const [followUpNotes, setFollowUpNotes] = React.useState("");

  const [draggedAppId, setDraggedAppId] = React.useState<string | null>(null);
  const [pendingSensitiveMove, setPendingSensitiveMove] = React.useState<{
    app: CandidateApplicationRecord;
    nextStatus: ApplicationStatus;
  } | null>(null);

  const activeBundle = bundle ?? initialScenarios.active;
  const isOffline = activeBundle.connectionState !== "online";

  const filteredApps = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeBundle.applications.filter((app) => {
      if (statusFilter !== "all" && app.status !== statusFilter) return false;
      if (q) {
        const hay =
          `${app.companyName} ${app.jobTitle} ${app.location} ${app.sourcePlatform} ${app.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeBundle.applications, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredApps.length / pageSize));
  const pagedApps = filteredApps.slice((page - 1) * pageSize, page * pageSize);
  const selectedApp = activeBundle.applications.find((a) => a.id === selectedAppId) ?? null;

  React.useEffect(() => {
    if (selectedApp) {
      setNotesDraft(selectedApp.notes);
    }
  }, [selectedApp]);

  const requestStatusChange = (app: CandidateApplicationRecord, nextStatus: ApplicationStatus) => {
    if (isOffline || app.status === nextStatus) return;
    if (SENSITIVE_STATUSES.has(nextStatus)) {
      setPendingSensitiveMove({ app, nextStatus });
      return;
    }
    updateApplicationStatus(app.id, nextStatus);
    notify({
      tone: "success",
      title: `Status updated (${app.companyName})`,
      description: `Moved to ${nextStatus}.`,
    });
  };

  const confirmSensitiveChange = () => {
    if (!pendingSensitiveMove) return;
    updateApplicationStatus(
      pendingSensitiveMove.app.id,
      pendingSensitiveMove.nextStatus,
      `Candidate confirmed status change to ${pendingSensitiveMove.nextStatus}.`
    );
    notify({
      tone: "info",
      title: `Status updated to ${pendingSensitiveMove.nextStatus}`,
    });
    setPendingSensitiveMove(null);
  };

  const handleAddFollowUp = (event: React.FormEvent) => {
    event.preventDefault();
    if (!selectedApp || !followUpTitle.trim() || !followUpDate) return;
    addFollowUp(selectedApp.id, {
      title: followUpTitle,
      dueDate: followUpDate,
      notes: followUpNotes,
    });
    setFollowUpTitle("");
    setFollowUpNotes("");
    notify({
      tone: "success",
      title: "Follow-up reminder added",
      description: "Tracked in session state only — MINI sends no external messages.",
    });
  };

  const statusAnalyticsData = APPLICATION_STATUS_ORDER.map((status) => ({
    status,
    count: activeBundle.applications.filter((a) => a.status === status).length,
  })).filter((row) => row.count > 0);

  const sourceAnalyticsData = Array.from(
    activeBundle.applications.reduce((map, app) => {
      map.set(app.sourcePlatform, (map.get(app.sourcePlatform) ?? 0) + 1);
      return map;
    }, new Map<string, number>())
  ).map(([source, count]) => ({ source, count }));

  const pendingFollowUpCount = activeBundle.applications.reduce(
    (sum, app) => sum + app.followUps.filter((f) => !f.completed).length,
    0
  );

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(s === "pending-validation" ? "active" : s);
  };

  return (
    <WorkspaceShell
      pageTitle="My Applications"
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
      externalOverlayOpen={Boolean(selectedApp || pendingSensitiveMove)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Tracking Only</Badge>
            <span className="text-foreground-secondary">
              Generating or downloading a resume never marks an application as Applied. Interview
              scheduled tracks your status only (no interview practice/coaching).
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="apps-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="apps-scenario"
              value={activeBundle.scenario}
              onChange={(e) => switchScenario(e.target.value as OpportunityScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Applications</option>
              <option value="new-candidate">Empty Tracker</option>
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
            <span>Offline mode active — status changes and reminders are read-only.</span>
          </div>
        )}

        {activeBundle.connectionState === "api-error" ? (
          <ErrorState
            title="Application tracker unavailable"
            code="applications_unavailable"
            message="Unable to load candidate application records."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <>
            <Card className="p-5">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      { id: "kanban", label: "Kanban Board", icon: Columns3 },
                      { id: "table", label: "Table View", icon: Table2 },
                      { id: "analytics", label: "Analytics", icon: BarChart3 },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setTab(item.id)}
                        className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                          tab === item.id
                            ? "border-active bg-accent-soft text-accent-secondary"
                            : "border-border bg-secondary text-foreground-secondary hover:text-foreground"
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.label}
                      </button>
                    );
                  })}
                  <Badge variant="neutral">{activeBundle.applications.length} Application(s)</Badge>
                  <Badge variant={pendingFollowUpCount > 0 ? "warning" : "success"}>
                    {pendingFollowUpCount} Pending Follow-up(s)
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-foreground-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      aria-label="Search applications"
                      placeholder="Search company, role, note..."
                      value={search}
                      onChange={(e) => {
                        setSearch(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-52 rounded-md border border-border bg-secondary pl-8 pr-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                    />
                  </div>

                  <select
                    aria-label="Filter application status"
                    value={statusFilter}
                    onChange={(e) => {
                      setStatusFilter(e.target.value as "all" | ApplicationStatus);
                      setPage(1);
                    }}
                    className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                  >
                    <option value="all">All 12 Statuses</option>
                    {APPLICATION_STATUS_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </Card>

            {filteredApps.length === 0 ? (
              <Card className="p-8">
                <EmptyState
                  icon={FolderKanban}
                  title="No tracked applications match this view"
                  description="Accept an opportunity in Job Discovery, Matched Jobs, or Saved Jobs to begin tracking."
                />
              </Card>
            ) : tab === "kanban" ? (
              <div
                aria-label="Application Kanban board"
                className="flex gap-4 overflow-x-auto pb-3"
              >
                {APPLICATION_STATUS_ORDER.map((status) => {
                  const colApps = filteredApps.filter((a) => a.status === status);
                  return (
                    <div
                      key={status}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={() => {
                        if (!draggedAppId) return;
                        const app = activeBundle.applications.find((a) => a.id === draggedAppId);
                        if (app) requestStatusChange(app, status);
                        setDraggedAppId(null);
                      }}
                      className="flex min-h-[340px] w-72 shrink-0 flex-col rounded-xl border border-border bg-card/85 p-3"
                    >
                      <div className="flex items-center justify-between border-b border-border pb-2.5">
                        <Badge variant={getStatusBadgeVariant(status)}>{status}</Badge>
                        <span className="font-mono text-xs text-foreground-muted">
                          {colApps.length}
                        </span>
                      </div>

                      <div className="mt-3 flex-1 space-y-2.5">
                        {colApps.length === 0 ? (
                          <p className="rounded border border-dashed border-border p-3 text-center text-[11px] text-foreground-muted">
                            No items in {status}
                          </p>
                        ) : (
                          colApps.map((app) => {
                            const nextFollowUp = app.followUps.find((f) => !f.completed);
                            return (
                              <div
                                key={app.id}
                                draggable={!isOffline}
                                onDragStart={() => setDraggedAppId(app.id)}
                                className="rounded-lg border border-border bg-secondary p-3 text-xs transition-colors hover:border-active"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div>
                                    <button
                                      type="button"
                                      onClick={() => setSelectedAppId(app.id)}
                                      className="text-left font-display text-sm font-semibold text-foreground hover:text-accent-secondary"
                                    >
                                      {app.jobTitle}
                                    </button>
                                    <p className="text-foreground-secondary">{app.companyName}</p>
                                  </div>
                                  <Badge variant="neutral">{app.sourcePlatform}</Badge>
                                </div>

                                <p className="mt-1.5 text-[11px] text-foreground-muted">
                                  {app.location} •{" "}
                                  {app.appliedDate
                                    ? `Applied ${app.appliedDate}`
                                    : "Not applied yet"}
                                </p>

                                <div className="mt-2 flex items-center gap-1.5 text-[11px]">
                                  {app.resumePassesExternalAtsGate ? (
                                    <span className="inline-flex items-center gap-1 text-status-success">
                                      <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                      {app.associatedResumeTitle} ({app.associatedResumeVersion})
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-status-warning">
                                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                      Resume locked until ATS &gt;= 80%
                                    </span>
                                  )}
                                </div>

                                {nextFollowUp && (
                                  <p className="mt-1.5 flex items-center gap-1 text-[11px] text-accent-cyan">
                                    <CalendarClock className="h-3 w-3" aria-hidden="true" />
                                    Follow-up: {nextFollowUp.dueDate}
                                  </p>
                                )}

                                {app.notes && (
                                  <p className="mt-1.5 line-clamp-2 text-[11px] text-foreground-muted">
                                    {app.notes}
                                  </p>
                                )}

                                <div className="mt-3 flex items-center justify-between gap-2 border-t border-border pt-2">
                                  <select
                                    aria-label={`Change status for ${app.jobTitle}`}
                                    disabled={isOffline}
                                    value={app.status}
                                    onChange={(e) =>
                                      requestStatusChange(app, e.target.value as ApplicationStatus)
                                    }
                                    className="h-7 min-w-0 flex-1 rounded border border-border bg-card px-1.5 text-[11px] text-foreground"
                                  >
                                    {APPLICATION_STATUS_ORDER.map((s) => (
                                      <option key={s} value={s}>
                                        {s}
                                      </option>
                                    ))}
                                  </select>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    onClick={() => setSelectedAppId(app.id)}
                                  >
                                    Inspect
                                  </Button>
                                </div>
                              </div>
                            );
                          })
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : tab === "table" ? (
              <Card className="p-5">
                <div className="overflow-x-auto rounded-lg border border-border">
                  <table className="w-full min-w-[920px] text-left text-xs">
                    <thead className="border-b border-border bg-secondary text-foreground-muted">
                      <tr>
                        <th className="px-3 py-2.5 font-medium">Company</th>
                        <th className="px-3 py-2.5 font-medium">Position</th>
                        <th className="px-3 py-2.5 font-medium">Location</th>
                        <th className="px-3 py-2.5 font-medium">Source</th>
                        <th className="px-3 py-2.5 font-medium">Applied</th>
                        <th className="px-3 py-2.5 font-medium">Status</th>
                        <th className="px-3 py-2.5 font-medium">Resume</th>
                        <th className="px-3 py-2.5 font-medium">Follow-up</th>
                        <th className="px-3 py-2.5 font-medium">Updated</th>
                        <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {pagedApps.map((app) => {
                        const nextFollow = app.followUps.find((f) => !f.completed);
                        return (
                          <tr key={app.id} className="hover:bg-secondary/60">
                            <td className="px-3 py-3 font-medium text-foreground">
                              {app.companyName}
                            </td>
                            <td className="px-3 py-3 text-foreground">{app.jobTitle}</td>
                            <td className="px-3 py-3 text-foreground-secondary">{app.location}</td>
                            <td className="px-3 py-3">
                              <Badge variant="neutral">{app.sourcePlatform}</Badge>
                            </td>
                            <td className="px-3 py-3 text-foreground-muted">
                              {app.appliedDate ?? "Not applied"}
                            </td>
                            <td className="px-3 py-3">
                              <Badge variant={getStatusBadgeVariant(app.status)}>
                                {app.status}
                              </Badge>
                            </td>
                            <td className="px-3 py-3">
                              {app.resumePassesExternalAtsGate ? (
                                <span className="inline-flex items-center gap-1 text-status-success">
                                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                                  {app.associatedResumeVersion}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-status-warning">
                                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                  Locked
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-3 text-foreground-secondary">
                              {nextFollow ? nextFollow.dueDate : "None"}
                            </td>
                            <td className="px-3 py-3 text-foreground-muted">{app.lastUpdated}</td>
                            <td className="px-3 py-3 text-right">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setSelectedAppId(app.id)}
                              >
                                Details
                              </Button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-foreground-muted">
                  <span>
                    Page {page} of {totalPages}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={page >= totalPages}
                      onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <Card className="p-5 lg:col-span-6">
                  <h2 className="font-display text-base font-semibold text-foreground">
                    Applications by Status
                  </h2>
                  <p className="text-xs text-foreground-muted">
                    Counts reflect current session records without fabricated outcomes.
                  </p>
                  <div className="mt-4 h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={statusAnalyticsData}
                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                        <XAxis
                          dataKey="status"
                          tick={{ fill: "var(--text-muted)", fontSize: 10 }}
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

                <Card className="p-5 lg:col-span-6">
                  <h2 className="font-display text-base font-semibold text-foreground">
                    Applications Over Time &amp; Sources
                  </h2>
                  <p className="text-xs text-foreground-muted">
                    Illustrative weekly applications vs candidate-logged responses.
                  </p>
                  <div className="mt-4 h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={activeBundle.analytics.timeline}
                        margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
                      >
                        <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                        <XAxis
                          dataKey="period"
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
                          dataKey="applications"
                          name="Applications"
                          fill="var(--accent-secondary)"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={false}
                        />
                        <Bar
                          dataKey="responses"
                          name="Responses"
                          fill="var(--accent-cyan)"
                          radius={[4, 4, 0, 0]}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {sourceAnalyticsData.map((item) => (
                      <Badge key={item.source} variant="neutral">
                        {item.source}: {item.count}
                      </Badge>
                    ))}
                  </div>
                </Card>
              </div>
            )}
          </>
        )}
      </div>

      {selectedApp && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
          <aside
            role="dialog"
            aria-modal="true"
            aria-label={`Application details for ${selectedApp.jobTitle}`}
            className="flex h-full w-full max-w-2xl flex-col border-l border-border bg-card shadow-modal"
          >
            <div className="flex items-start justify-between gap-3 border-b border-border p-5">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={getStatusBadgeVariant(selectedApp.status)}>
                    {selectedApp.status}
                  </Badge>
                  <Badge variant="neutral">{selectedApp.sourcePlatform}</Badge>
                </div>
                <h2 className="mt-1.5 font-display text-lg font-bold text-foreground">
                  {selectedApp.jobTitle} — {selectedApp.companyName}
                </h2>
                <p className="text-xs text-foreground-muted">
                  {selectedApp.location} • {selectedApp.workArrangement}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close application details"
                onClick={() => setSelectedAppId(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-xs">
              <div className="rounded-lg border border-border bg-secondary p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">Original Role Summary</span>
                  {selectedApp.applicationUrl && (
                    <a
                      href={selectedApp.applicationUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-accent-secondary hover:underline"
                    >
                      Original Posting
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
                <p className="mt-1.5 leading-relaxed text-foreground-secondary">
                  {selectedApp.jobDescriptionSummary}
                </p>
                <p className="mt-2 text-[11px] text-foreground-muted">
                  Recruiter: {selectedApp.recruiterName ?? "Not supplied"} • Contact:{" "}
                  {selectedApp.recruiterContact ?? "Not supplied"}
                </p>
              </div>

              <div className="rounded-lg border border-border bg-secondary p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    Associated Resume &amp; External ATS Gate
                  </span>
                  {selectedApp.resumePassesExternalAtsGate ? (
                    <Badge variant="success">ATS Validated (&gt;= 80%)</Badge>
                  ) : (
                    <Badge variant="warning">Locked — Unvalidated</Badge>
                  )}
                </div>

                {selectedApp.resumePassesExternalAtsGate ? (
                  <div className="mt-2 space-y-1 text-foreground-secondary">
                    <p>
                      Version:{" "}
                      <span className="font-mono text-foreground">
                        {selectedApp.associatedResumeTitle}
                      </span>{" "}
                      ({selectedApp.associatedResumeVersion})
                    </p>
                    <p className="text-status-success">{selectedApp.externalAtsSummary}</p>
                  </div>
                ) : (
                  <div className="mt-2 flex items-start gap-2 rounded border border-status-warning/35 bg-card p-3 text-foreground-secondary">
                    <Lock
                      className="mt-0.5 h-4 w-4 shrink-0 text-status-warning"
                      aria-hidden="true"
                    />
                    <span>
                      Resume preview and download remain locked in My Applications until the exact
                      version achieves at least 80% across every required external ATS website.
                    </span>
                  </div>
                )}
              </div>

              <div className="rounded-lg border border-border bg-secondary p-4">
                <label htmlFor="app-notes-textarea" className="block font-semibold text-foreground">
                  Candidate Notes
                </label>
                <textarea
                  id="app-notes-textarea"
                  rows={3}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  className="mt-2 w-full rounded-md border border-border bg-card px-3 py-2 text-foreground"
                />
                <div className="mt-2 flex justify-end">
                  <Button
                    type="button"
                    size="sm"
                    disabled={isOffline}
                    onClick={() => {
                      updateApplicationNotes(selectedApp.id, notesDraft);
                      notify({ tone: "success", title: "Application notes saved" });
                    }}
                  >
                    Save Notes
                  </Button>
                </div>
              </div>

              <div id="followups" className="rounded-lg border border-border bg-secondary p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">
                    Follow-Up Management ({selectedApp.followUps.length})
                  </span>
                  <span className="text-[11px] text-foreground-muted">
                    No automated emails or messages sent
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  {selectedApp.followUps.map((fu) => (
                    <div
                      key={fu.id}
                      className="flex items-start justify-between gap-2 rounded border border-border bg-card p-2.5"
                    >
                      <div className="space-y-0.5">
                        <label className="flex items-center gap-2 font-medium text-foreground">
                          <input
                            type="checkbox"
                            checked={fu.completed}
                            disabled={isOffline}
                            onChange={() => toggleFollowUp(selectedApp.id, fu.id)}
                          />
                          <span
                            className={fu.completed ? "line-through text-foreground-muted" : ""}
                          >
                            {fu.title}
                          </span>
                        </label>
                        {fu.notes && (
                          <p className="pl-5 text-[11px] text-foreground-muted">{fu.notes}</p>
                        )}
                      </div>
                      <Badge variant={fu.completed ? "success" : "info"}>{fu.dueDate}</Badge>
                    </div>
                  ))}
                </div>

                <form
                  onSubmit={handleAddFollowUp}
                  className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12"
                >
                  <input
                    type="text"
                    aria-label="Follow-up title"
                    placeholder="Reminder title..."
                    value={followUpTitle}
                    onChange={(e) => setFollowUpTitle(e.target.value)}
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground sm:col-span-5"
                  />
                  <input
                    type="date"
                    aria-label="Follow-up due date"
                    value={followUpDate}
                    onChange={(e) => setFollowUpDate(e.target.value)}
                    className="h-9 rounded-md border border-border bg-card px-2 text-foreground sm:col-span-3"
                  />
                  <input
                    type="text"
                    aria-label="Follow-up note"
                    placeholder="Optional note..."
                    value={followUpNotes}
                    onChange={(e) => setFollowUpNotes(e.target.value)}
                    className="h-9 rounded-md border border-border bg-card px-2.5 text-foreground sm:col-span-4"
                  />
                  <div className="sm:col-span-12">
                    <Button type="submit" size="sm" variant="outline" disabled={isOffline}>
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      Add Follow-up Reminder
                    </Button>
                  </div>
                </form>
              </div>

              <div className="rounded-lg border border-border bg-secondary p-4">
                <p className="font-semibold text-foreground">Status History</p>
                <div className="mt-3 space-y-2 border-l border-border pl-4">
                  {selectedApp.history.map((entry) => (
                    <div key={entry.id} className="relative space-y-0.5">
                      <span
                        className="absolute -left-[21px] top-1.5 h-2 w-2 rounded-full bg-accent-secondary"
                        aria-hidden="true"
                      />
                      <div className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
                        <span className="font-medium text-foreground">{entry.status}</span>
                        <span className="font-mono text-[10px] text-foreground-muted">
                          {entry.timestamp}
                        </span>
                      </div>
                      <p className="text-[11px] text-foreground-secondary">{entry.note}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      <Dialog
        open={Boolean(pendingSensitiveMove)}
        onOpenChange={() => setPendingSensitiveMove(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-status-warning" aria-hidden="true" />
              Confirm Sensitive Status Transition
            </DialogTitle>
            <DialogDescription>
              Move {pendingSensitiveMove?.app.jobTitle} ({pendingSensitiveMove?.app.companyName})
              from {pendingSensitiveMove?.app.status} to {pendingSensitiveMove?.nextStatus}?
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setPendingSensitiveMove(null)}
            >
              Cancel
            </Button>
            <Button type="button" size="sm" onClick={confirmSensitiveChange}>
              Confirm Transition
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </WorkspaceShell>
  );
}
