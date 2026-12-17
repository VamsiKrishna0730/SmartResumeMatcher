"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  Clock,
  ExternalLink,
  LayoutGrid,
  List,
  Pencil,
  Scale,
  Search,
  Sparkles,
  ThumbsDown,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";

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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import type {
  OpportunityJob,
  OpportunityScenarioId,
  OpportunityWorkspaceBundle,
  SavedJobMetadata,
} from "@/lib/opportunities/types";

interface SavedJobsViewProps {
  initialScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
}

export function SavedJobsView({ initialScenarios }: SavedJobsViewProps) {
  const { notify } = useToast();
  const {
    bundle,
    switchScenario,
    removeSaved,
    updateSavedDetails,
    rejectJob,
    openApprovalForJob,
    compareJobIds,
    toggleCompareJob,
    clearCompareJobs,
    markAllNotificationsRead,
    toggleNotificationRead,
  } = useOpportunitySession(initialScenarios);

  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState("all");
  const [expiryFilter, setExpiryFilter] = React.useState<"all" | "active" | "expiring" | "expired">(
    "all"
  );
  const [sortBy, setSortBy] = React.useState<"savedAt" | "deadline" | "match">("savedAt");
  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [editingNoteJob, setEditingNoteJob] = React.useState<{
    job: OpportunityJob;
    meta: SavedJobMetadata;
  } | null>(null);
  const [noteDraft, setNoteDraft] = React.useState("");
  const [categoryDraft, setCategoryDraft] = React.useState("");
  const [confirmAction, setConfirmAction] = React.useState<{
    type: "remove" | "reject";
    job: OpportunityJob;
  } | null>(null);

  const activeBundle = bundle ?? initialScenarios.active;
  const isOffline = activeBundle.connectionState !== "online";
  const acceptedSet = React.useMemo(
    () => new Set(activeBundle.applications.map((a) => a.jobId)),
    [activeBundle.applications]
  );

  const savedPairs = React.useMemo(() => {
    return Object.values(activeBundle.savedJobs)
      .map((meta) => {
        const job = activeBundle.jobs.find((j) => j.id === meta.jobId);
        return job ? { job, meta } : null;
      })
      .filter((item): item is { job: OpportunityJob; meta: SavedJobMetadata } => Boolean(item));
  }, [activeBundle.jobs, activeBundle.savedJobs]);

  const categories = Array.from(new Set(savedPairs.map((p) => p.meta.category)));
  const expiringCount = savedPairs.filter(
    ({ job }) => !job.isExpired && job.daysUntilDeadline !== null && job.daysUntilDeadline <= 7
  ).length;

  const filteredPairs = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return savedPairs
      .filter(({ job, meta }) => {
        if (categoryFilter !== "all" && meta.category !== categoryFilter) return false;
        if (expiryFilter === "active" && job.isExpired) return false;
        if (
          expiryFilter === "expiring" &&
          (job.isExpired || job.daysUntilDeadline === null || job.daysUntilDeadline > 7)
        ) {
          return false;
        }
        if (expiryFilter === "expired" && !job.isExpired) return false;
        if (q) {
          const hay =
            `${job.jobTitle} ${job.companyName} ${job.location} ${meta.notes} ${meta.category}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === "savedAt") return b.meta.savedAt.localeCompare(a.meta.savedAt);
        if (sortBy === "match") {
          return (b.job.matchPercentage ?? -1) - (a.job.matchPercentage ?? -1);
        }
        return (a.job.daysUntilDeadline ?? 999) - (b.job.daysUntilDeadline ?? 999);
      });
  }, [savedPairs, categoryFilter, expiryFilter, search, sortBy]);

  const handleOpenNoteEditor = (job: OpportunityJob, meta: SavedJobMetadata) => {
    setEditingNoteJob({ job, meta });
    setNoteDraft(meta.notes);
    setCategoryDraft(meta.category);
  };

  const handleSaveNotes = () => {
    if (!editingNoteJob) return;
    updateSavedDetails(
      editingNoteJob.job.id,
      noteDraft,
      categoryDraft.trim() || editingNoteJob.meta.category
    );
    notify({
      tone: "success",
      title: "Saved job notes updated",
      description: "Stored in temporary session state.",
    });
    setEditingNoteJob(null);
  };

  const handleConfirmDestructive = () => {
    if (!confirmAction) return;
    if (confirmAction.type === "remove") {
      removeSaved(confirmAction.job.id);
      notify({
        tone: "info",
        title: "Removed from Saved Jobs",
        description: `${confirmAction.job.jobTitle} unsaved across all dashboards.`,
      });
    } else {
      rejectJob(confirmAction.job.id);
      notify({
        tone: "info",
        title: "Opportunity rejected",
        description: `${confirmAction.job.jobTitle} removed from Saved Jobs and recommendations.`,
      });
    }
    setConfirmAction(null);
  };

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(s === "pending-validation" ? "active" : s);
  };

  return (
    <WorkspaceShell
      pageTitle="Saved Jobs"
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
      externalOverlayOpen={Boolean(editingNoteJob || confirmAction)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Synchronized Bookmarks</Badge>
            <span className="text-foreground-secondary">
              Saving a role never approves resume generation or submits an application
              automatically.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="saved-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="saved-scenario"
              value={activeBundle.scenario}
              onChange={(e) => switchScenario(e.target.value as OpportunityScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Bookmarks</option>
              <option value="new-candidate">Empty Saved Jobs</option>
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
            <span>Offline mode active — saved notes and deletions are paused.</span>
          </div>
        )}

        {activeBundle.connectionState === "api-error" ? (
          <ErrorState
            title="Saved jobs unavailable"
            code="saved_unavailable"
            message="Could not retrieve saved opportunities."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Card className="p-4">
                <p className="text-xs font-medium text-foreground-muted">Saved Opportunities</p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {savedPairs.length}
                </p>
                <p className="text-[11px] text-foreground-secondary">Unique bookmarked roles</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-foreground-muted">
                  Expiring Soon (&lt;= 7d)
                </p>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-status-warning">
                  {expiringCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">Prioritize decision</p>
              </Card>
              <Card className="p-4">
                <p className="text-xs font-medium text-foreground-muted">Selected to Compare</p>
                <div className="mt-1 flex items-center justify-between">
                  <p className="font-display text-2xl font-bold tabular-nums text-accent-cyan">
                    {compareJobIds.length}/3
                  </p>
                  {compareJobIds.length > 0 && (
                    <div className="flex items-center gap-2">
                      <Link
                        href="/matches"
                        className="text-xs font-medium text-accent-secondary hover:underline"
                      >
                        Compare Matrix →
                      </Link>
                      <button
                        type="button"
                        onClick={clearCompareJobs}
                        className="text-foreground-muted hover:text-foreground"
                        aria-label="Clear compare selection"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </Card>
            </div>

            <Card className="p-5">
              <div className="flex flex-col justify-between gap-3 border-b border-border pb-4 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-foreground-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      aria-label="Search saved jobs"
                      placeholder="Search saved title, company, or note..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="h-9 w-60 rounded-md border border-border bg-secondary pl-8 pr-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                    />
                  </div>

                  <select
                    aria-label="Filter saved category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                  >
                    <option value="all">All Categories</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter expired status"
                    value={expiryFilter}
                    onChange={(e) =>
                      setExpiryFilter(e.target.value as "all" | "active" | "expiring" | "expired")
                    }
                    className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active Only</option>
                    <option value="expiring">Expiring Soon</option>
                    <option value="expired">Expired Only</option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Sort saved jobs"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as "savedAt" | "deadline" | "match")}
                    className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                  >
                    <option value="savedAt">Newest Saved</option>
                    <option value="deadline">Soonest Deadline</option>
                    <option value="match">Highest Match</option>
                  </select>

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

              {filteredPairs.length === 0 ? (
                <div className="pt-6">
                  <EmptyState
                    icon={Bookmark}
                    title="No saved opportunities found"
                    description="Save opportunities from Job Discovery or Matched Jobs to track deadlines and personal notes here."
                    actionLabel="Browse Job Discovery"
                    onAction={() => {
                      if (typeof window !== "undefined") window.location.assign("/jobs");
                    }}
                  />
                </div>
              ) : viewMode === "grid" ? (
                <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                  {filteredPairs.map(({ job, meta }) => {
                    const isExpiringSoon =
                      !job.isExpired &&
                      job.daysUntilDeadline !== null &&
                      job.daysUntilDeadline <= 7;
                    const isAccepted = acceptedSet.has(job.id);
                    const isCompared = compareJobIds.includes(job.id);

                    return (
                      <Card
                        key={job.id}
                        className="flex flex-col justify-between bg-secondary/75 p-4 text-xs"
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge variant="neutral">{meta.category}</Badge>
                                {job.isExpired && <Badge variant="error">Expired</Badge>}
                                {isExpiringSoon && (
                                  <Badge variant="warning">
                                    <Clock className="h-3 w-3" aria-hidden="true" />
                                    Expiring soon
                                  </Badge>
                                )}
                                {isAccepted && <Badge variant="success">Accepted</Badge>}
                              </div>
                              <h2 className="mt-2 font-display text-base font-semibold text-foreground">
                                {job.jobTitle}
                              </h2>
                              <p className="text-foreground-secondary">
                                {job.companyName} • {job.location}
                              </p>
                            </div>
                            {job.matchPercentage !== null && (
                              <ProgressRing
                                value={job.matchPercentage}
                                size={42}
                                strokeWidth={3.5}
                                label={`Career match ${job.matchPercentage}%`}
                              />
                            )}
                          </div>

                          <div className="text-[11px] text-foreground-muted">
                            Saved {meta.savedAt} • Deadline: {job.deadline ?? "Not disclosed"}
                          </div>

                          <div className="rounded-md border border-border bg-card/85 p-3">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-[10px] uppercase text-foreground-muted">
                                Personal Note
                              </span>
                              <button
                                type="button"
                                onClick={() => handleOpenNoteEditor(job, meta)}
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-secondary hover:underline"
                              >
                                <Pencil className="h-3 w-3" aria-hidden="true" />
                                {meta.notes ? "Edit" : "Add note"}
                              </button>
                            </div>
                            <p className="mt-1 text-foreground-secondary">
                              {meta.notes || "No personal notes added yet."}
                            </p>
                          </div>
                        </div>

                        <div className="mt-4 space-y-2 border-t border-border pt-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <Button
                              type="button"
                              size="sm"
                              disabled={isOffline || job.isExpired}
                              onClick={() => openApprovalForJob(job)}
                            >
                              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                              Accept Opportunity
                            </Button>

                            {job.applicationUrl ? (
                              <a
                                href={job.applicationUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[11px] font-medium text-foreground hover:border-active"
                              >
                                Posting
                                <ExternalLink className="h-3 w-3" aria-hidden="true" />
                              </a>
                            ) : (
                              <span className="text-[11px] text-foreground-muted">
                                Link unavailable
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <Button
                              type="button"
                              size="sm"
                              variant={isCompared ? "secondary" : "outline"}
                              onClick={() => toggleCompareJob(job.id)}
                            >
                              <Scale className="h-3 w-3" aria-hidden="true" />
                              {isCompared ? "Compared" : "Compare"}
                            </Button>

                            <div className="flex items-center gap-1">
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                disabled={isOffline}
                                onClick={() => setConfirmAction({ type: "reject", job })}
                              >
                                <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                                Reject
                              </Button>
                              <Button
                                type="button"
                                size="icon"
                                variant="ghost"
                                aria-label={`Remove ${job.jobTitle} from saved`}
                                disabled={isOffline}
                                onClick={() => setConfirmAction({ type: "remove", job })}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-status-error" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-5 overflow-x-auto rounded-lg border border-border">
                  <table className="w-full min-w-[760px] text-left text-xs">
                    <thead className="border-b border-border bg-secondary text-foreground-muted">
                      <tr>
                        <th className="px-3 py-2.5 font-medium">Role &amp; Company</th>
                        <th className="px-3 py-2.5 font-medium">Category</th>
                        <th className="px-3 py-2.5 font-medium">Saved / Deadline</th>
                        <th className="px-3 py-2.5 font-medium">Note</th>
                        <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {filteredPairs.map(({ job, meta }) => (
                        <tr key={job.id}>
                          <td className="px-3 py-3">
                            <p className="font-semibold text-foreground">{job.jobTitle}</p>
                            <p className="text-[11px] text-foreground-muted">
                              {job.companyName} • {job.location}
                            </p>
                          </td>
                          <td className="px-3 py-3">
                            <Badge variant="neutral">{meta.category}</Badge>
                          </td>
                          <td className="px-3 py-3 text-foreground-secondary">
                            <p>Saved {meta.savedAt}</p>
                            <p className="text-[11px] text-foreground-muted">
                              Due: {job.deadline ?? "Not disclosed"}
                            </p>
                          </td>
                          <td className="max-w-xs px-3 py-3 text-foreground-secondary">
                            <p className="truncate">{meta.notes || "No note"}</p>
                            <button
                              type="button"
                              onClick={() => handleOpenNoteEditor(job, meta)}
                              className="text-[11px] text-accent-secondary hover:underline"
                            >
                              Edit note
                            </button>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <div className="flex justify-end gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                disabled={isOffline || job.isExpired}
                                onClick={() => openApprovalForJob(job)}
                              >
                                Accept
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="ghost"
                                onClick={() => setConfirmAction({ type: "remove", job })}
                              >
                                Remove
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </>
        )}
      </div>

      <Dialog open={Boolean(editingNoteJob)} onOpenChange={() => setEditingNoteJob(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Personal Notes</DialogTitle>
            <DialogDescription>
              {editingNoteJob?.job.jobTitle} — {editingNoteJob?.job.companyName}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-3 text-xs">
            <div className="space-y-1.5">
              <label htmlFor="saved-category-input" className="block font-medium text-foreground">
                Category Label
              </label>
              <input
                id="saved-category-input"
                type="text"
                value={categoryDraft}
                onChange={(e) => setCategoryDraft(e.target.value)}
                className="h-9 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="saved-note-textarea" className="block font-medium text-foreground">
                Personal Notes
              </label>
              <textarea
                id="saved-note-textarea"
                rows={4}
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                className="w-full rounded-md border border-border bg-secondary px-3 py-2 text-foreground"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => setEditingNoteJob(null)}
              >
                Cancel
              </Button>
              <Button type="button" size="sm" onClick={handleSaveNotes}>
                Save Note
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(confirmAction)} onOpenChange={() => setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-status-warning" aria-hidden="true" />
              {confirmAction?.type === "remove"
                ? "Remove Saved Opportunity?"
                : "Reject Opportunity?"}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.type === "remove"
                ? `Remove ${confirmAction.job.jobTitle} (${confirmAction.job.companyName}) from Saved Jobs?`
                : `Reject ${confirmAction?.job.jobTitle} (${confirmAction?.job.companyName})? This removes it from Saved Jobs and discovery recommendations.`}
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button type="button" size="sm" variant="danger" onClick={handleConfirmDestructive}>
              {confirmAction?.type === "remove" ? "Confirm Remove" : "Confirm Reject"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <CandidateApprovalDialog />
    </WorkspaceShell>
  );
}
