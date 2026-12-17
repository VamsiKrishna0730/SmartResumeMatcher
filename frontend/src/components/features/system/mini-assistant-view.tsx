"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Briefcase,
  Check,
  Copy,
  Cpu,
  FileCheck2,
  FolderKanban,
  Lock,
  MessageSquare,
  PanelLeft,
  PanelRight,
  Paperclip,
  Pencil,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Square,
  Trash2,
  WifiOff,
  X,
} from "lucide-react";

import { MiniAssistantSymbol } from "@/components/brand/mini-assistant-symbol";
import { useCareerSession } from "@/components/features/career/career-session-context";
import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { useStudioSession } from "@/components/features/studio/studio-session-context";
import { useSystemSession } from "@/components/features/system/system-session-context";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { CareerScenarioId, CareerWorkspaceBundle } from "@/lib/career/types";
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import { getAssistantSafeResumeContext } from "@/lib/studio/release-eligibility";
import type { StudioScenarioId, StudioWorkspaceBundle } from "@/lib/studio/types";
import type { SystemScenarioId, SystemWorkspaceBundle } from "@/lib/system/types";

const HOME_SUGGESTION_CARDS = [
  {
    title: "Find matching jobs",
    prompt: "Find jobs matching my profile.",
    href: "/jobs",
    category: "Job Discovery",
  },
  {
    title: "Review my Career Memory",
    prompt: "Show my verified skills.",
    href: "/memory",
    category: "Career Memory",
  },
  {
    title: "Update my profile",
    prompt: "Identify missing information.",
    href: "/profile",
    category: "Profile",
  },
  {
    title: "Analyze my uploaded resume",
    prompt: "Review Resume Roaster findings.",
    href: "/studio/analyzer",
    category: "Resume Studio",
  },
  {
    title: "Generate a job-specific resume",
    prompt: "Generate a resume for this accepted job.",
    href: "/studio/builder",
    category: "Resume Studio",
  },
  {
    title: "Explain my job match",
    prompt: "Explain this job match.",
    href: "/matches",
    category: "Job Matching",
  },
  {
    title: "Review my applications",
    prompt: "Show pending applications.",
    href: "/applications",
    category: "Applications",
  },
  {
    title: "Show my validated resumes",
    prompt: "Show my validated resume history.",
    href: "/studio/resumes",
    category: "My Resumes",
  },
  {
    title: "Explain my ATS report",
    prompt: "Explain why my locked resume requires >= 80% external ATS validation.",
    href: "/studio/ats-reports",
    category: "ATS Reports",
  },
] as const;

const CAPABILITY_GROUPS = {
  "Career Memory": [
    "Show my verified skills.",
    "Update my project information.",
    "Show my education history.",
    "Identify missing information.",
    "Review my career timeline.",
  ],
  "Job Discovery": [
    "Find jobs matching my profile.",
    "Show remote opportunities.",
    "Explain this job match.",
    "Compare two job opportunities.",
    "Show my saved jobs.",
  ],
  "Resume Management": [
    "Generate a resume for this accepted job.",
    "Improve my professional summary.",
    "Apply the Google XYZ formula.",
    "Review Resume Roaster findings.",
    "Show my validated resume history.",
  ],
  "Application Tracking": [
    "Show pending applications.",
    "Add a follow-up reminder.",
    "Update application status.",
    "Show recent application activity.",
  ],
} as const;

function getGreetingPrefix() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

interface MiniAssistantViewProps {
  initialSystemScenarios: Record<SystemScenarioId, SystemWorkspaceBundle>;
  initialOppScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
  initialStudioScenarios: Record<StudioScenarioId, StudioWorkspaceBundle>;
  initialCareerScenarios: Record<CareerScenarioId, CareerWorkspaceBundle>;
}

export function MiniAssistantView({
  initialSystemScenarios,
  initialOppScenarios,
  initialStudioScenarios,
  initialCareerScenarios,
}: MiniAssistantViewProps) {
  const { notify } = useToast();
  const {
    bundle: sysBundle,
    switchScenario,
    activeConversationId,
    setActiveConversationId,
    createConversation,
    renameConversation,
    deleteConversation,
    clearConversationMessages,
    togglePinConversation,
    setConversationContext,
    sendAssistantMessage,
    setConversationState,
    toShellNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSystemSession(initialSystemScenarios);

  const oppSession = useOpportunitySession(initialOppScenarios);
  const studioSession = useStudioSession(initialStudioScenarios);
  const careerSession = useCareerSession(initialCareerScenarios);

  const [convSearch, setConvSearch] = React.useState("");
  const [composer, setComposer] = React.useState("");
  const [attachedContextNote, setAttachedContextNote] = React.useState<string | null>(null);
  const [renamingId, setRenamingId] = React.useState<string | null>(null);
  const [renameDraft, setRenameDraft] = React.useState("");
  const [mobileHistoryOpen, setMobileHistoryOpen] = React.useState(false);
  const [mobileContextOpen, setMobileContextOpen] = React.useState(false);
  const [activeCapabilityTab, setActiveCapabilityTab] =
    React.useState<keyof typeof CAPABILITY_GROUPS>("Career Memory");

  const activeSys = sysBundle ?? initialSystemScenarios.active;
  const activeOpp = oppSession.bundle ?? initialOppScenarios.active;
  const activeStudio = studioSession.bundle ?? initialStudioScenarios.active;
  const activeCareer = careerSession.bundle ?? initialCareerScenarios.active;

  const isOffline = activeSys.connectionState !== "online";
  const isProviderInterrupted = activeSys.scenario === "assistant-unavailable";

  const visibleConversations = activeSys.conversations.filter(
    (c) => !convSearch.trim() || c.title.toLowerCase().includes(convSearch.trim().toLowerCase())
  );
  const activeConversation =
    activeSys.conversations.find((c) => c.id === activeConversationId) ?? null;

  const selectedJob =
    activeOpp.jobs.find((j) => j.id === activeConversation?.contextJobId) ??
    activeOpp.jobs[0] ??
    null;
  const selectedResume =
    activeStudio.resumes.find((r) => r.id === activeConversation?.contextResumeId) ??
    activeStudio.resumes[1] ??
    activeStudio.resumes[0] ??
    null;

  const safeResumeContext = selectedResume ? getAssistantSafeResumeContext(selectedResume) : null;

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (!composer.trim()) return;
    let convId = activeConversation?.id;
    if (!convId) {
      const created = createConversation(composer.slice(0, 36));
      convId = created.id;
    }
    sendAssistantMessage(
      convId,
      attachedContextNote ? `${composer.trim()} [Context: ${attachedContextNote}]` : composer,
      isOffline || isProviderInterrupted
    );
    setComposer("");
    setAttachedContextNote(null);
  };

  const handleCopyMessage = async (text: string) => {
    try {
      if (navigator?.clipboard?.writeText) await navigator.clipboard.writeText(text);
      notify({ tone: "success", title: "Message copied" });
    } catch {
      notify({ tone: "info", title: "Clipboard unavailable in browser context" });
    }
  };

  const symbolState =
    isProviderInterrupted || isOffline
      ? "idle"
      : activeConversation?.state === "Processing request" ||
          activeConversation?.state === "Retrieving Career Memory"
        ? "processing"
        : "idle";

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(s === "offline" ? "offline" : s === "api-error" ? "api-error" : "active");
  };

  return (
    <WorkspaceShell
      pageTitle="MINI AI Assistant"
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
      apiAvailable={activeSys.connectionState === "online" && !isProviderInterrupted}
      externalOverlayOpen={mobileHistoryOpen || mobileContextOpen}
      hideFloatingAssistant
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Conversational Career Assistant</Badge>
            <span className="text-foreground-secondary">
              Cyclic provider order: OpenRouter → Groq AI → Cerebras → Cloudflare Workers AI →
              OpenRouter. Live AI inference awaits backend credentials.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="assistant-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="assistant-scenario"
              value={activeSys.scenario}
              onChange={(e) => switchScenario(e.target.value as SystemScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Interactive Workspace</option>
              <option value="assistant-unavailable">Provider Switching / Unavailable</option>
              <option value="offline">Offline State</option>
              <option value="api-error">Service Unavailable</option>
            </select>
          </div>
        </div>

        {(isOffline || isProviderInterrupted) && activeSys.connectionState !== "api-error" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-lg border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs"
          >
            {isOffline ? (
              <WifiOff className="h-4 w-4 text-status-warning" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4 text-status-warning" aria-hidden="true" />
            )}
            <span>
              {isOffline
                ? "Offline mode active — MINI AI Assistant cannot reach external AI providers."
                : "Temporarily unavailable — OpenRouter quota exhausted; cyclic failover is queued for Groq AI / Cerebras without exposing credentials."}
            </span>
          </div>
        )}

        {activeSys.connectionState === "api-error" ? (
          <ErrorState
            title="MINI Assistant service unavailable"
            code="assistant_unavailable"
            message="Unable to load conversation workspace right now."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* LEFT PANEL (Desktop History) */}
            <Card className="hidden flex-col p-4 text-xs xl:col-span-3 xl:flex">
              <div className="flex items-center justify-between gap-2 pb-3">
                <span className="font-display text-sm font-bold text-foreground">
                  Conversations
                </span>
                <Button type="button" size="sm" onClick={() => createConversation()}>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  New Chat
                </Button>
              </div>

              <div className="relative mb-3">
                <Search
                  className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-foreground-muted"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Search conversations"
                  placeholder="Search conversations..."
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                  className="h-9 w-full rounded-md border border-border bg-secondary pl-8 pr-2.5 text-xs text-foreground"
                />
              </div>

              <button
                type="button"
                onClick={() => setActiveConversationId(null)}
                className={`mb-3 flex items-center gap-2 rounded-md border px-3 py-2 text-left font-medium ${
                  !activeConversation
                    ? "border-active bg-accent-soft text-accent-secondary"
                    : "border-border bg-secondary text-foreground-secondary hover:text-foreground"
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                Assistant Home &amp; Shortcuts
              </button>

              <div className="flex-1 space-y-2 overflow-y-auto">
                {visibleConversations.map((conv) => (
                  <div
                    key={conv.id}
                    className={`rounded-lg border p-2.5 ${
                      activeConversation?.id === conv.id
                        ? "border-active bg-elevated"
                        : "border-border bg-secondary/70"
                    }`}
                  >
                    {renamingId === conv.id ? (
                      <div className="flex gap-1">
                        <input
                          type="text"
                          aria-label="Rename conversation title"
                          value={renameDraft}
                          onChange={(e) => setRenameDraft(e.target.value)}
                          className="h-7 min-w-0 flex-1 rounded border border-border bg-card px-2 text-xs text-foreground"
                        />
                        <Button
                          type="button"
                          size="icon"
                          className="h-7 w-7"
                          aria-label="Save conversation name"
                          onClick={() => {
                            renameConversation(conv.id, renameDraft);
                            setRenamingId(null);
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setActiveConversationId(conv.id)}
                        className="w-full text-left"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate font-semibold text-foreground">
                            {conv.title}
                          </span>
                          {conv.pinned && (
                            <Pin className="h-3 w-3 shrink-0 text-accent-cyan" aria-hidden="true" />
                          )}
                        </div>
                        <p className="mt-0.5 text-[10px] text-foreground-muted">
                          {conv.updatedAt} • {conv.state}
                        </p>
                      </button>
                    )}

                    <div className="mt-2 flex items-center justify-end gap-1 border-t border-border pt-1.5">
                      <button
                        type="button"
                        aria-label={`Pin ${conv.title}`}
                        onClick={() => togglePinConversation(conv.id)}
                        className="rounded p-1 text-foreground-muted hover:bg-card hover:text-foreground"
                      >
                        <Pin className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Rename ${conv.title}`}
                        onClick={() => {
                          setRenamingId(conv.id);
                          setRenameDraft(conv.title);
                        }}
                        className="rounded p-1 text-foreground-muted hover:bg-card hover:text-foreground"
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete ${conv.title}`}
                        onClick={() => deleteConversation(conv.id)}
                        className="rounded p-1 text-status-error hover:bg-card"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* CENTER PANEL */}
            <Card className="flex min-h-[620px] flex-col p-5 xl:col-span-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-3">
                  <MiniAssistantSymbol size="sm" state={symbolState} />
                  <div>
                    <h2 className="font-display text-base font-bold text-foreground">
                      {activeConversation ? activeConversation.title : "MINI Career Assistant"}
                    </h2>
                    <p className="text-[11px] text-foreground-muted">
                      State:{" "}
                      <span className="font-medium text-accent-cyan">
                        {isOffline || isProviderInterrupted
                          ? "Temporarily unavailable"
                          : (activeConversation?.state ?? "Idle")}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="xl:hidden"
                    onClick={() => setMobileHistoryOpen(true)}
                  >
                    <PanelLeft className="h-3.5 w-3.5" aria-hidden="true" />
                    History
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="xl:hidden"
                    onClick={() => setMobileContextOpen(true)}
                  >
                    <PanelRight className="h-3.5 w-3.5" aria-hidden="true" />
                    Context
                  </Button>

                  {activeConversation && (
                    <>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => setConversationState(activeConversation.id, "Idle")}
                      >
                        <Square className="h-3 w-3" aria-hidden="true" />
                        Stop
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => clearConversationMessages(activeConversation.id)}
                      >
                        Clear
                      </Button>
                    </>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-4 overflow-y-auto py-4">
                {!activeConversation || activeConversation.messages.length === 0 ? (
                  <div className="space-y-5">
                    <div className="rounded-xl border border-border bg-hero-aura p-5">
                      <h3 className="font-display text-xl font-bold text-foreground">
                        {getGreetingPrefix()}, {activeOpp.candidate.firstName}.
                      </h3>
                      <p className="mt-1 text-xs text-foreground-secondary">
                        How can I help with your career today? Choose a direct workspace workflow or
                        load a structured capability prompt below.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                      {HOME_SUGGESTION_CARDS.map((card) => (
                        <div
                          key={card.title}
                          className="flex flex-col justify-between rounded-lg border border-border bg-secondary/75 p-3 text-xs"
                        >
                          <div>
                            <span className="font-mono text-[10px] uppercase text-accent-secondary">
                              {card.category}
                            </span>
                            <p className="mt-1 font-semibold text-foreground">{card.title}</p>
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <Link
                              href={card.href}
                              className="font-medium text-accent-cyan hover:underline"
                            >
                              Open →
                            </Link>
                            <button
                              type="button"
                              onClick={() => setComposer(card.prompt)}
                              className="text-[11px] text-foreground-muted hover:text-foreground"
                            >
                              Use prompt
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  activeConversation.messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`rounded-lg p-3.5 text-xs ${
                        msg.role === "user"
                          ? "ml-auto max-w-[85%] bg-accent-soft text-foreground"
                          : "max-w-[90%] border border-border bg-secondary text-foreground-secondary"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 pb-1 text-[10px] text-foreground-muted">
                        <span className="font-semibold uppercase">
                          {msg.role === "user" ? activeOpp.candidate.firstName : "MINI Status"}
                        </span>
                        <div className="flex items-center gap-2">
                          <span>{msg.timestamp}</span>
                          <button
                            type="button"
                            aria-label="Copy message"
                            onClick={() => handleCopyMessage(msg.text)}
                            className="hover:text-foreground"
                          >
                            <Copy className="h-3 w-3" />
                          </button>
                          {msg.role !== "user" && (
                            <button
                              type="button"
                              aria-label="Retry request"
                              onClick={() =>
                                sendAssistantMessage(
                                  activeConversation.id,
                                  "Retry last verification summary",
                                  isOffline || isProviderInterrupted
                                )
                              }
                              className="hover:text-foreground"
                            >
                              <RefreshCw className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="leading-relaxed">{msg.text}</p>
                    </div>
                  ))
                )}
              </div>

              <div className="border-t border-border pt-3">
                <div className="mb-2 flex flex-wrap gap-1.5">
                  {(Object.keys(CAPABILITY_GROUPS) as Array<keyof typeof CAPABILITY_GROUPS>).map(
                    (tab) => (
                      <button
                        key={tab}
                        type="button"
                        onClick={() => setActiveCapabilityTab(tab)}
                        className={`rounded px-2 py-1 text-[11px] font-medium ${
                          activeCapabilityTab === tab
                            ? "bg-accent-soft text-accent-secondary"
                            : "bg-secondary text-foreground-muted hover:text-foreground"
                        }`}
                      >
                        {tab}
                      </button>
                    )
                  )}
                </div>

                <div className="mb-3 flex flex-wrap gap-1.5">
                  {CAPABILITY_GROUPS[activeCapabilityTab].map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => setComposer(prompt)}
                      className="rounded-md border border-border bg-secondary px-2 py-1 text-[11px] text-foreground-secondary hover:border-active hover:text-foreground"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>

                {attachedContextNote && (
                  <div className="mb-2 flex items-center justify-between rounded border border-border bg-secondary px-2.5 py-1.5 text-[11px]">
                    <span>Attached verified context: {attachedContextNote}</span>
                    <button
                      type="button"
                      aria-label="Remove attached context"
                      onClick={() => setAttachedContextNote(null)}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="icon"
                    variant="outline"
                    aria-label="Attach verified job context"
                    onClick={() =>
                      setAttachedContextNote(
                        selectedJob
                          ? `${selectedJob.jobTitle} (${selectedJob.companyName})`
                          : "Verified Career Memory"
                      )
                    }
                  >
                    <Paperclip className="h-4 w-4" />
                  </Button>
                  <input
                    type="text"
                    aria-label="Message MINI Career Assistant"
                    placeholder="Ask about Career Memory, matched jobs, ATS gates, or applications..."
                    value={composer}
                    onChange={(e) => setComposer(e.target.value)}
                    className="h-10 min-w-0 flex-1 rounded-md border border-border bg-secondary px-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                  />
                  <Button type="submit" size="sm" disabled={!composer.trim()}>
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    Send
                  </Button>
                </form>
              </div>
            </Card>

            {/* RIGHT PANEL (Desktop Context) */}
            <Card className="hidden flex-col space-y-4 p-4 text-xs xl:col-span-3 xl:flex">
              <div className="border-b border-border pb-3">
                <h3 className="font-display text-sm font-bold text-foreground">
                  Candidate Context
                </h3>
                <p className="text-[11px] text-foreground-muted">
                  Strict privacy &amp; locked-resume boundaries enforced
                </p>
              </div>

              <div className="space-y-2 rounded-lg border border-border bg-secondary p-3">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Briefcase className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
                  Selected Job Context
                </p>
                {selectedJob ? (
                  <>
                    <p className="font-medium text-foreground">{selectedJob.jobTitle}</p>
                    <p className="text-[11px] text-foreground-muted">
                      {selectedJob.companyName} • {selectedJob.matchPercentage ?? "Pending"}% match
                    </p>
                  </>
                ) : (
                  <p className="text-foreground-muted">No job selected.</p>
                )}
              </div>

              <div className="space-y-2 rounded-lg border border-border bg-secondary p-3">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  {safeResumeContext?.isLocked ? (
                    <Lock className="h-3.5 w-3.5 text-status-warning" aria-hidden="true" />
                  ) : (
                    <FileCheck2 className="h-3.5 w-3.5 text-status-success" aria-hidden="true" />
                  )}
                  Resume Context ({safeResumeContext?.version ?? "None"})
                </p>
                {safeResumeContext && (
                  <>
                    <p className="font-medium text-foreground">{safeResumeContext.title}</p>
                    <p className="text-[11px] text-foreground-secondary">
                      {safeResumeContext.safeSummaryNotice}
                    </p>
                  </>
                )}
              </div>

              <div className="space-y-2 rounded-lg border border-border bg-secondary p-3">
                <p className="flex items-center gap-1.5 font-semibold text-foreground">
                  <Cpu className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
                  Verified Career Memory ({activeCareer.memoryRecords.length})
                </p>
                <p className="text-[11px] text-foreground-secondary">
                  {activeCareer.profile.skills.length} verified skills •{" "}
                  {activeCareer.profile.projects.length} projects •{" "}
                  <Link href="/memory" className="text-accent-secondary hover:underline">
                    Inspect Graph
                  </Link>
                </p>
              </div>

              <div className="space-y-2 border-t border-border pt-3">
                <p className="font-mono text-[10px] uppercase text-foreground-muted">
                  Cyclic AI Provider Chain
                </p>
                {activeSys.providerChain.map((node) => (
                  <div
                    key={node.name}
                    className="rounded border border-border bg-secondary/70 p-2 text-[11px]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-foreground">
                        {node.order}. {node.name}
                      </span>
                      <Badge
                        variant={
                          node.status === "Provider available"
                            ? "success"
                            : node.status === "Request queued"
                              ? "info"
                              : "warning"
                        }
                      >
                        {node.status}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* MOBILE HISTORY DRAWER */}
      {mobileHistoryOpen && (
        <div className="fixed inset-0 z-50 flex justify-start bg-black/55 backdrop-blur-sm xl:hidden">
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Conversation history drawer"
            className="flex h-full w-full max-w-xs flex-col border-r border-border bg-card p-4 text-xs shadow-modal"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold">
                <MessageSquare className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                Conversations
              </span>
              <button
                type="button"
                aria-label="Close conversation history"
                onClick={() => setMobileHistoryOpen(false)}
                className="rounded p-1 text-foreground-muted hover:bg-elevated"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <Button
              type="button"
              size="sm"
              className="mt-3"
              onClick={() => {
                createConversation();
                setMobileHistoryOpen(false);
              }}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              New Chat
            </Button>
            <div className="mt-3 flex-1 space-y-2 overflow-y-auto">
              {visibleConversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setActiveConversationId(c.id);
                    setMobileHistoryOpen(false);
                  }}
                  className="w-full rounded border border-border bg-secondary p-2.5 text-left"
                >
                  <p className="font-semibold text-foreground">{c.title}</p>
                  <p className="text-[10px] text-foreground-muted">{c.updatedAt}</p>
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* MOBILE CONTEXT DRAWER */}
      {mobileContextOpen && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm xl:hidden">
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="Candidate context drawer"
            className="flex h-full w-full max-w-xs flex-col space-y-4 border-l border-border bg-card p-4 text-xs shadow-modal"
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <span className="inline-flex items-center gap-1.5 font-display text-sm font-bold">
                <FolderKanban className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                Candidate Context
              </span>
              <button
                type="button"
                aria-label="Close context drawer"
                onClick={() => setMobileContextOpen(false)}
                className="rounded p-1 text-foreground-muted hover:bg-elevated"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {safeResumeContext && (
              <div className="rounded border border-border bg-secondary p-3">
                <p className="font-semibold text-foreground">{safeResumeContext.title}</p>
                <p className="mt-1 text-[11px] text-foreground-secondary">
                  {safeResumeContext.safeSummaryNotice}
                </p>
              </div>
            )}
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] uppercase text-foreground-muted">
                Target Resume Selector
              </p>
              {activeStudio.resumes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => {
                    if (activeConversation) {
                      setConversationContext(activeConversation.id, { contextResumeId: r.id });
                    }
                    setMobileContextOpen(false);
                  }}
                  className="w-full rounded border border-border bg-secondary px-2.5 py-2 text-left text-foreground"
                >
                  {r.title} ({r.currentVersion})
                </button>
              ))}
            </div>
          </aside>
        </div>
      )}
    </WorkspaceShell>
  );
}
