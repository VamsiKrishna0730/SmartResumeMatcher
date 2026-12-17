"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  Bookmark,
  Briefcase,
  CheckCheck,
  Clock,
  Eye,
  FileCheck2,
  FolderOpen,
  Lock,
  MailOpen,
  Search,
  Settings2,
  ShieldAlert,
  Sparkles,
  ThumbsDown,
  Trash2,
  UserCheck,
  WifiOff,
} from "lucide-react";

import { CandidateApprovalDialog } from "@/components/features/opportunities/candidate-approval-dialog";
import { JobDetailWorkspace } from "@/components/features/opportunities/job-detail-workspace";
import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { useStudioSession } from "@/components/features/studio/studio-session-context";
import { useSystemSession } from "@/components/features/system/system-session-context";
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
import type {
  OpportunityJob,
  OpportunityScenarioId,
  OpportunityWorkspaceBundle,
} from "@/lib/opportunities/types";
import { canReleaseResumeRecord } from "@/lib/studio/release-eligibility";
import type { StudioScenarioId, StudioWorkspaceBundle } from "@/lib/studio/types";
import type {
  NotificationTabFilter,
  NotificationTimeBucket,
  SystemNotification,
  SystemScenarioId,
  SystemWorkspaceBundle,
} from "@/lib/system/types";

const TIME_BUCKETS: readonly NotificationTimeBucket[] = [
  "Today",
  "Yesterday",
  "Last seven days",
  "Earlier",
];

const FILTER_TABS: Array<{ id: NotificationTabFilter; label: string }> = [
  { id: "all", label: "All notifications" },
  { id: "unread", label: "Unread" },
  { id: "job", label: "Job opportunities" },
  { id: "resume", label: "Resume updates" },
  { id: "career", label: "Career updates" },
  { id: "application", label: "Applications" },
  { id: "system", label: "System" },
];

function getTopicIcon(group: SystemNotification["tabGroup"]) {
  switch (group) {
    case "job":
      return Briefcase;
    case "resume":
      return FileCheck2;
    case "career":
      return UserCheck;
    case "application":
      return FolderOpen;
    default:
      return ShieldAlert;
  }
}

interface NotificationCenterViewProps {
  initialSystemScenarios: Record<SystemScenarioId, SystemWorkspaceBundle>;
  initialOppScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
  initialStudioScenarios: Record<StudioScenarioId, StudioWorkspaceBundle>;
}

export function NotificationCenterView({
  initialSystemScenarios,
  initialOppScenarios,
  initialStudioScenarios,
}: NotificationCenterViewProps) {
  const { notify } = useToast();
  const {
    bundle: sysBundle,
    switchScenario,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
    updateNotificationPrefs,
    toShellNotifications,
  } = useSystemSession(initialSystemScenarios);

  const oppSession = useOpportunitySession(initialOppScenarios);
  const studioSession = useStudioSession(initialStudioScenarios);

  const [activeTab, setActiveTab] = React.useState<NotificationTabFilter>("all");
  const [search, setSearch] = React.useState("");
  const [prefsOpen, setPrefsOpen] = React.useState(false);
  const [detailJob, setDetailJob] = React.useState<OpportunityJob | null>(null);

  const activeSys = sysBundle ?? initialSystemScenarios.active;
  const activeOpp = oppSession.bundle ?? initialOppScenarios.active;
  const activeStudio = studioSession.bundle ?? initialStudioScenarios.active;
  const isOffline = activeSys.connectionState !== "online";

  const unreadCount = activeSys.notifications.filter((n) => !n.read).length;

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeSys.notifications.filter((n) => {
      if (activeTab === "unread" && n.read) return false;
      if (activeTab !== "all" && activeTab !== "unread" && n.tabGroup !== activeTab) return false;
      if (q) {
        const hay = `${n.title} ${n.message} ${n.topic}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [activeSys.notifications, activeTab, search]);

  const rejectedSet = new Set(activeOpp.rejectedJobIds);
  const acceptedSet = new Set(activeOpp.applications.map((a) => a.jobId));

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(
      s === "offline"
        ? "offline"
        : s === "api-error"
          ? "api-error"
          : s === "new-candidate"
            ? "unread-empty"
            : "active"
    );
  };

  return (
    <WorkspaceShell
      pageTitle="Notification Center"
      breadcrumbGroup="Intelligence"
      candidate={activeOpp.candidate}
      jobs={projectDashboardJobsFromBundle(activeOpp)}
      resumes={activeOpp.resumes}
      notifications={toShellNotifications()}
      onMarkAllNotificationsRead={markAllNotificationsRead}
      onToggleNotificationRead={(id) => {
        const item = activeSys.notifications.find((n) => n.id === id);
        if (item) markNotificationRead(id, !item.read);
      }}
      isDevPreview={activeSys.isIllustrativePreview}
      scenario={
        activeSys.scenario === "offline"
          ? "offline"
          : activeSys.scenario === "api-error"
            ? "api-error"
            : "active"
      }
      onScenarioChange={handleShellScenario}
      apiAvailable={activeSys.connectionState === "online"}
      externalOverlayOpen={prefsOpen || Boolean(detailJob)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Synchronized Alerts</Badge>
            <span className="text-foreground-secondary">
              Job actions synchronize with Saved Jobs, Discovery, and My Applications. Locked draft
              content never surfaces in notifications.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="notif-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="notif-scenario"
              value={activeSys.scenario}
              onChange={(e) => switchScenario(e.target.value as SystemScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Notifications</option>
              <option value="unread-empty">All Read</option>
              <option value="offline">Offline State</option>
              <option value="api-error">Service Unavailable</option>
            </select>
          </div>
        </div>

        {isOffline && activeSys.connectionState === "offline" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-lg border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs"
          >
            <WifiOff className="h-4 w-4 text-status-warning" aria-hidden="true" />
            <span>Offline mode active — notification updates and preferences are read-only.</span>
          </div>
        )}

        {activeSys.connectionState === "api-error" ? (
          <ErrorState
            title="Notification service unavailable"
            code="notifications_unavailable"
            message="Unable to synchronize notifications right now."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <>
            <Card className="p-5">
              <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 lg:flex-row lg:items-center">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Bell className="h-5 w-5 text-accent-secondary" aria-hidden="true" />
                  <h2 className="font-display text-xl font-bold text-foreground">
                    Notification Center
                  </h2>
                  <Badge variant={unreadCount > 0 ? "accent" : "neutral"}>
                    {unreadCount} unread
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
                      aria-label="Search notifications"
                      placeholder="Search alerts..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="h-9 w-52 rounded-md border border-border bg-secondary pl-8 pr-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                    />
                  </div>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isOffline || unreadCount === 0}
                    onClick={() => {
                      markAllNotificationsRead();
                      notify({ tone: "success", title: "All notifications marked as read" });
                    }}
                  >
                    <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    Mark all as read
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    onClick={() => setPrefsOpen(true)}
                  >
                    <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Notification Preferences
                  </Button>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {FILTER_TABS.map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      activeTab === tab.id
                        ? "border-active bg-accent-soft text-accent-secondary"
                        : "border-border bg-secondary text-foreground-secondary hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </Card>

            {filtered.length === 0 ? (
              <Card className="p-8">
                <EmptyState
                  icon={Bell}
                  title="No notifications in this filter"
                  description="Reset search filters or check back when new job matches or ATS validations arrive."
                  actionLabel={activeTab !== "all" || search ? "Show All" : undefined}
                  onAction={() => {
                    setActiveTab("all");
                    setSearch("");
                  }}
                />
              </Card>
            ) : (
              <div className="space-y-6">
                {TIME_BUCKETS.map((bucket) => {
                  const items = filtered.filter((n) => n.timeBucket === bucket);
                  if (items.length === 0) return null;

                  return (
                    <div key={bucket} className="space-y-3">
                      <h3 className="font-mono text-xs font-semibold uppercase tracking-wider text-foreground-muted">
                        {bucket} ({items.length})
                      </h3>

                      {items.map((notif) => {
                        const Icon = getTopicIcon(notif.tabGroup);
                        const linkedJob = notif.linkedJobId
                          ? activeOpp.jobs.find((j) => j.id === notif.linkedJobId)
                          : null;
                        const linkedResume = notif.linkedResumeId
                          ? activeStudio.resumes.find((r) => r.id === notif.linkedResumeId)
                          : null;
                        const isJobSaved = linkedJob
                          ? Boolean(activeOpp.savedJobs[linkedJob.id])
                          : false;
                        const isJobAccepted = linkedJob ? acceptedSet.has(linkedJob.id) : false;
                        const isJobRejected = linkedJob ? rejectedSet.has(linkedJob.id) : false;
                        const isResumeReleased = linkedResume
                          ? canReleaseResumeRecord(linkedResume)
                          : false;

                        return (
                          <Card
                            key={notif.id}
                            className={`p-5 text-xs transition-colors ${
                              notif.read ? "bg-card/85" : "border-active/60 bg-elevated/80"
                            }`}
                          >
                            <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-start">
                              <div className="flex items-start gap-3">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-accent-secondary">
                                  <Icon className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <div className="space-y-1.5">
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    {!notif.read && <Badge variant="accent">Unread</Badge>}
                                    <Badge variant="neutral">{notif.topic}</Badge>
                                    <Badge
                                      variant={
                                        notif.priority === "High"
                                          ? "warning"
                                          : notif.priority === "Normal"
                                            ? "info"
                                            : "neutral"
                                      }
                                    >
                                      {notif.priority} priority
                                    </Badge>
                                    <span className="text-[11px] text-foreground-muted">
                                      • {notif.relativeTime}
                                    </span>
                                  </div>
                                  <h4 className="font-display text-sm font-bold text-foreground">
                                    {notif.title}
                                  </h4>
                                  <p className="leading-relaxed text-foreground-secondary">
                                    {notif.message}
                                  </p>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="ghost"
                                  disabled={isOffline}
                                  onClick={() => markNotificationRead(notif.id, !notif.read)}
                                >
                                  <MailOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                  {notif.read ? "Mark unread" : "Mark read"}
                                </Button>
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  aria-label={`Dismiss ${notif.title}`}
                                  disabled={isOffline}
                                  onClick={() => dismissNotification(notif.id)}
                                >
                                  <Trash2 className="h-3.5 w-3.5 text-status-error" />
                                </Button>
                              </div>
                            </div>

                            {linkedJob && !isJobRejected && (
                              <div className="mt-4 rounded-lg border border-border bg-secondary/80 p-4">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <p className="font-semibold text-foreground">
                                      {linkedJob.jobTitle} — {linkedJob.companyName}
                                    </p>
                                    <p className="text-[11px] text-foreground-muted">
                                      {linkedJob.location} • {linkedJob.employmentType} • Source:{" "}
                                      {linkedJob.sourcePlatform} • Posted {linkedJob.postedDate} •
                                      Deadline: {linkedJob.deadline ?? "Not disclosed"}
                                    </p>
                                  </div>
                                  <Badge variant="info">
                                    {linkedJob.matchPercentage !== null
                                      ? `${linkedJob.matchPercentage}% Career Match`
                                      : "Match Pending"}
                                  </Badge>
                                </div>

                                <div className="mt-2.5 flex flex-wrap gap-1.5">
                                  {linkedJob.matchingSkills.slice(0, 4).map((s) => (
                                    <Badge key={s} variant="success">
                                      Matched: {s}
                                    </Badge>
                                  ))}
                                  {linkedJob.missingSkills.map((s) => (
                                    <Badge key={s} variant="warning">
                                      Missing: {s}
                                    </Badge>
                                  ))}
                                </div>

                                <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-border pt-3">
                                  <Button
                                    type="button"
                                    size="sm"
                                    disabled={isOffline || linkedJob.isExpired}
                                    onClick={() => {
                                      markNotificationRead(notif.id, true);
                                      oppSession.openApprovalForJob(linkedJob);
                                    }}
                                  >
                                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                                    {isJobAccepted
                                      ? "Accepted (View Workflow)"
                                      : "Accept and generate resume"}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setDetailJob(linkedJob)}
                                  >
                                    <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                    View job description
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant={isJobSaved ? "secondary" : "outline"}
                                    disabled={isOffline}
                                    onClick={() => {
                                      const nowSaved = oppSession.toggleSave(linkedJob.id);
                                      notify({
                                        tone: "info",
                                        title: nowSaved
                                          ? "Saved to Saved Jobs"
                                          : "Removed from Saved Jobs",
                                      });
                                    }}
                                  >
                                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                                    {isJobSaved ? "Saved" : "Save for later"}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    disabled={isOffline}
                                    onClick={() => {
                                      oppSession.rejectJob(linkedJob.id);
                                      markNotificationRead(notif.id, true);
                                      notify({
                                        tone: "info",
                                        title: "Opportunity rejected",
                                      });
                                    }}
                                  >
                                    <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
                                    Reject opportunity
                                  </Button>
                                </div>
                              </div>
                            )}

                            {linkedResume && (
                              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary/75 px-3.5 py-2.5">
                                {isResumeReleased ? (
                                  <>
                                    <span className="text-status-success">
                                      Released {linkedResume.currentVersion} validated &gt;= 80% on
                                      all required external ATS providers.
                                    </span>
                                    <Link
                                      href="/studio/resumes"
                                      className="font-semibold text-accent-secondary hover:underline"
                                    >
                                      View &amp; Edit Released Resume →
                                    </Link>
                                  </>
                                ) : (
                                  <>
                                    <span className="inline-flex items-center gap-1.5 text-status-warning">
                                      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                      Locked draft ({linkedResume.currentVersion}) — preview and
                                      download hidden until external ATS passes &gt;= 80%.
                                    </span>
                                    <Link
                                      href="/studio/ats-reports"
                                      className="font-semibold text-accent-secondary hover:underline"
                                    >
                                      Inspect ATS Gate Status →
                                    </Link>
                                  </>
                                )}
                              </div>
                            )}

                            {!linkedJob && !linkedResume && notif.actionHref && (
                              <div className="mt-3">
                                <Link
                                  href={notif.actionHref}
                                  onClick={() => markNotificationRead(notif.id, true)}
                                  className="inline-flex items-center gap-1 font-medium text-accent-secondary hover:underline"
                                >
                                  {notif.actionLabel ?? "Open workspace"} →
                                </Link>
                              </div>
                            )}
                          </Card>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}
      </div>

      <Dialog open={prefsOpen} onOpenChange={setPrefsOpen}>
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Notification Preferences</DialogTitle>
            <DialogDescription>
              External channels (Email, Telegram, Browser Push) are integration-pending; MINI sends
              zero external messages or permission prompts during this milestone.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-4 space-y-4 text-xs">
            <div className="space-y-2 rounded-lg border border-border bg-secondary p-4">
              <p className="font-semibold text-foreground">Delivery Channels</p>
              {[
                { key: "inAppEnabled" as const, label: "In-app notifications", pending: false },
                { key: "emailEnabled" as const, label: "Email notifications", pending: true },
                { key: "telegramEnabled" as const, label: "Telegram notifications", pending: true },
                { key: "browserEnabled" as const, label: "Browser notifications", pending: true },
              ].map((ch) => (
                <div key={ch.key} className="flex items-center justify-between">
                  <label className="flex items-center gap-2 text-foreground">
                    <input
                      type="checkbox"
                      checked={activeSys.notificationPrefs[ch.key]}
                      disabled={ch.pending || isOffline}
                      onChange={(e) => updateNotificationPrefs({ [ch.key]: e.target.checked })}
                    />
                    {ch.label}
                  </label>
                  {ch.pending ? (
                    <Badge variant="warning">
                      <Clock className="mr-1 h-3 w-3" aria-hidden="true" />
                      Integration pending
                    </Badge>
                  ) : (
                    <Badge variant="success">Active</Badge>
                  )}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label htmlFor="pref-frequency" className="block font-medium text-foreground">
                  Digest Frequency
                </label>
                <select
                  id="pref-frequency"
                  value={activeSys.notificationPrefs.frequency}
                  disabled={isOffline}
                  onChange={(e) =>
                    updateNotificationPrefs({
                      frequency: e.target.value as "Immediate" | "Daily summary" | "Weekly summary",
                    })
                  }
                  className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                >
                  <option value="Immediate">Immediate</option>
                  <option value="Daily summary">Daily summary</option>
                  <option value="Weekly summary">Weekly summary</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="pref-timezone" className="block font-medium text-foreground">
                  Time Zone
                </label>
                <select
                  id="pref-timezone"
                  value={activeSys.notificationPrefs.timezone}
                  disabled={isOffline}
                  onChange={(e) => updateNotificationPrefs({ timezone: e.target.value })}
                  className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                >
                  <option value="Asia/Kolkata">Asia/Kolkata (IST)</option>
                  <option value="UTC">UTC</option>
                  <option value="America/New_York">America/New_York (EST)</option>
                  <option value="Europe/Berlin">Europe/Berlin (CET)</option>
                </select>
              </div>
            </div>

            <div className="rounded-lg border border-border bg-secondary p-4">
              <div className="flex items-center justify-between">
                <label htmlFor="pref-min-match" className="font-medium text-foreground">
                  Minimum Job Match Alert Threshold
                </label>
                <span className="font-mono font-bold text-accent-cyan">
                  {activeSys.notificationPrefs.minimumMatchThreshold}%
                </span>
              </div>
              <input
                id="pref-min-match"
                type="range"
                min={50}
                max={95}
                step={5}
                value={activeSys.notificationPrefs.minimumMatchThreshold}
                onChange={(e) =>
                  updateNotificationPrefs({ minimumMatchThreshold: Number(e.target.value) })
                }
                className="mt-2 w-full accent-violet-500"
              />
            </div>

            <div className="flex justify-end">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  setPrefsOpen(false);
                  notify({
                    tone: "success",
                    title: "Notification preferences updated",
                    description: "Stored in temporary session state.",
                  });
                }}
              >
                Save Preferences
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(detailJob)} onOpenChange={() => setDetailJob(null)}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{detailJob?.jobTitle}</DialogTitle>
            <DialogDescription>{detailJob?.companyName}</DialogDescription>
          </DialogHeader>
          {detailJob && (
            <JobDetailWorkspace
              job={detailJob}
              isSaved={Boolean(activeOpp.savedJobs[detailJob.id])}
              isAccepted={acceptedSet.has(detailJob.id)}
              isRejected={rejectedSet.has(detailJob.id)}
              isOffline={isOffline}
              onAccept={(j) => {
                setDetailJob(null);
                oppSession.openApprovalForJob(j);
              }}
              onToggleSave={(id) => oppSession.toggleSave(id)}
              onReject={(id) => {
                oppSession.rejectJob(id);
                setDetailJob(null);
              }}
              onReportExpired={(id) => oppSession.reportExpired(id)}
            />
          )}
        </DialogContent>
      </Dialog>

      <CandidateApprovalDialog />
    </WorkspaceShell>
  );
}
