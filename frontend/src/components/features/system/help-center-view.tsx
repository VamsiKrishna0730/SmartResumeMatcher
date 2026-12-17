"use client";

import * as React from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  LifeBuoy,
  Search,
  WifiOff,
} from "lucide-react";

import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { useSystemSession } from "@/components/features/system/system-session-context";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import type { SystemScenarioId, SystemWorkspaceBundle } from "@/lib/system/types";

interface HelpCenterViewProps {
  initialSystemScenarios: Record<SystemScenarioId, SystemWorkspaceBundle>;
  initialOppScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
}

export function HelpCenterView({
  initialSystemScenarios,
  initialOppScenarios,
}: HelpCenterViewProps) {
  const { notify } = useToast();
  const {
    bundle: sysBundle,
    switchScenario,
    toShellNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSystemSession(initialSystemScenarios);
  const oppSession = useOpportunitySession(initialOppScenarios);

  const [search, setSearch] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState("all");
  const [openFaqId, setOpenFaqId] = React.useState<string | null>("faq-locked");
  const [supportSubject, setSupportSubject] = React.useState("");
  const [supportMessage, setSupportMessage] = React.useState("");

  const activeSys = sysBundle ?? initialSystemScenarios.active;
  const activeOpp = oppSession.bundle ?? initialOppScenarios.active;
  const isOffline = activeSys.connectionState !== "online";

  const categories = Array.from(new Set(activeSys.helpArticles.map((a) => a.category)));

  const filteredArticles = activeSys.helpArticles.filter((art) => {
    if (selectedCategory !== "all" && art.category !== selectedCategory) return false;
    if (search.trim()) {
      const hay = `${art.title} ${art.summary} ${art.steps.join(" ")}`.toLowerCase();
      if (!hay.includes(search.trim().toLowerCase())) return false;
    }
    return true;
  });

  const filteredFaqs = activeSys.faqs.filter((faq) => {
    if (!search.trim()) return true;
    return `${faq.question} ${faq.answer}`.toLowerCase().includes(search.trim().toLowerCase());
  });

  const handleSupportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportMessage.trim()) return;
    notify({
      tone: "info",
      title: "Support intake preview only",
      description:
        "External helpdesk ticketing is not connected yet. No support request was transmitted.",
    });
    setSupportSubject("");
    setSupportMessage("");
  };

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(s === "offline" ? "offline" : s === "api-error" ? "api-error" : "active");
  };

  return (
    <WorkspaceShell
      pageTitle="Help & Support"
      breadcrumbGroup="System"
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
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Self-Service Knowledge Base</Badge>
            <span className="text-foreground-secondary">
              Accurate documentation for MINI workflows. External ticketing remains offline in this
              milestone.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="help-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="help-scenario"
              value={activeSys.scenario}
              onChange={(e) => switchScenario(e.target.value as SystemScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Help Center</option>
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
            <span>Offline mode active — viewing local cached documentation.</span>
          </div>
        )}

        {activeSys.connectionState === "api-error" ? (
          <ErrorState
            title="Help center unavailable"
            code="help_unavailable"
            message="Unable to fetch documentation articles right now."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <>
            <Card className="bg-hero-aura p-6">
              <h2 className="font-display text-2xl font-bold text-foreground">
                How can MINI help you?
              </h2>
              <p className="mt-1 text-xs text-foreground-secondary">
                Search guides on Career Memory, Document Verification, Job Matching, Resume Roaster,
                and External ATS &gt;= 80% validation.
              </p>

              <div className="relative mt-4 max-w-xl">
                <Search
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-foreground-muted"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Search help articles and FAQ"
                  placeholder="Search articles, ATS rules, Career Memory, or troubleshooting..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-10 w-full rounded-md border border-border bg-card pl-9 pr-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`rounded-md border px-2.5 py-1 font-medium ${
                    selectedCategory === "all"
                      ? "border-active bg-accent-soft text-accent-secondary"
                      : "border-border bg-card text-foreground-secondary"
                  }`}
                >
                  All Guides
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-md border px-2.5 py-1 font-medium ${
                      selectedCategory === cat
                        ? "border-active bg-accent-soft text-accent-secondary"
                        : "border-border bg-card text-foreground-secondary"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </Card>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="space-y-4 xl:col-span-7">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                  <h3 className="font-display text-lg font-semibold text-foreground">
                    Help Articles ({filteredArticles.length})
                  </h3>
                </div>

                {filteredArticles.length === 0 ? (
                  <Card className="p-6">
                    <EmptyState
                      icon={BookOpen}
                      title="No matching articles"
                      description="Clear search filters to view all MINI platform documentation."
                      actionLabel="Reset Search"
                      onAction={() => {
                        setSearch("");
                        setSelectedCategory("all");
                      }}
                    />
                  </Card>
                ) : (
                  filteredArticles.map((art) => (
                    <Card key={art.id} className="p-5 text-xs">
                      <Badge variant="neutral">{art.category}</Badge>
                      <h4 className="mt-2 font-display text-base font-bold text-foreground">
                        {art.title}
                      </h4>
                      <p className="mt-1 text-foreground-secondary">{art.summary}</p>
                      <ul className="mt-3 space-y-1 text-foreground-muted">
                        {art.steps.map((step) => (
                          <li key={step}>• {step}</li>
                        ))}
                      </ul>
                    </Card>
                  ))
                )}

                <Card id="faq" className="p-5 text-xs">
                  <div className="flex items-center gap-2 border-b border-border pb-3">
                    <HelpCircle className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                    <h3 className="font-display text-base font-bold text-foreground">
                      Frequently Asked Questions ({filteredFaqs.length})
                    </h3>
                  </div>

                  <div className="mt-3 space-y-2">
                    {filteredFaqs.map((faq) => {
                      const open = openFaqId === faq.id;
                      return (
                        <div key={faq.id} className="rounded-lg border border-border bg-secondary">
                          <button
                            type="button"
                            onClick={() => setOpenFaqId(open ? null : faq.id)}
                            className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left font-semibold text-foreground"
                          >
                            <span>{faq.question}</span>
                            {open ? (
                              <ChevronUp className="h-4 w-4 shrink-0" />
                            ) : (
                              <ChevronDown className="h-4 w-4 shrink-0" />
                            )}
                          </button>
                          {open && (
                            <p className="border-t border-border px-4 py-3 leading-relaxed text-foreground-secondary">
                              {faq.answer}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </Card>
              </div>

              <div className="xl:col-span-5">
                <Card className="p-5 text-xs">
                  <div className="flex items-center gap-2 border-b border-border pb-3">
                    <LifeBuoy className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                    <div>
                      <h3 className="font-display text-base font-bold text-foreground">
                        Support Request Draft
                      </h3>
                      <p className="text-[11px] text-foreground-muted">
                        Support submission backend pending — drafts do not transmit externally.
                      </p>
                    </div>
                  </div>

                  <form onSubmit={handleSupportSubmit} className="mt-4 space-y-3">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="support-subject"
                        className="block font-medium text-foreground"
                      >
                        Subject
                      </label>
                      <input
                        id="support-subject"
                        type="text"
                        placeholder="e.g. Question about external ATS validation status"
                        value={supportSubject}
                        onChange={(e) => setSupportSubject(e.target.value)}
                        className="h-9 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label
                        htmlFor="support-message"
                        className="block font-medium text-foreground"
                      >
                        Describe the issue
                      </label>
                      <textarea
                        id="support-message"
                        rows={4}
                        placeholder="Avoid sharing passwords or API secrets..."
                        value={supportMessage}
                        onChange={(e) => setSupportMessage(e.target.value)}
                        className="w-full rounded-md border border-border bg-secondary px-3 py-2 text-foreground"
                      />
                    </div>
                    <Button
                      type="submit"
                      size="sm"
                      disabled={isOffline || !supportSubject.trim() || !supportMessage.trim()}
                    >
                      Preview Support Request
                    </Button>
                  </form>
                </Card>
              </div>
            </div>
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
