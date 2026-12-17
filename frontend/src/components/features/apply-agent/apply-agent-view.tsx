"use client";

import * as React from "react";
import Link from "next/link";
import { BookMarked, CheckCircle2, ExternalLink, Lock, ShieldCheck, Wand2 } from "lucide-react";

import { AnswerLibraryPanel } from "@/components/features/apply-agent/answer-library-panel";
import { useApplyAgentSession } from "@/components/features/apply-agent/apply-agent-session-context";
import { ApplyAgentSidePanel } from "@/components/features/apply-agent/apply-agent-side-panel";
import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { useStudioSession } from "@/components/features/studio/studio-session-context";
import { useSystemSession } from "@/components/features/system/system-session-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { APPLY_SCENARIO_LABELS } from "@/lib/apply-agent/constants";
import type { ApplyAgentScenarioId, ApplyAgentWorkspaceBundle } from "@/lib/apply-agent/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import { canReleaseResumeRecord } from "@/lib/studio/release-eligibility";
import type {
  StudioResumeRecord,
  StudioScenarioId,
  StudioWorkspaceBundle,
} from "@/lib/studio/types";

interface ApplyAgentViewProps {
  initialScenarios: Record<ApplyAgentScenarioId, ApplyAgentWorkspaceBundle>;
  initialOppScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
  initialStudioScenarios: Record<StudioScenarioId, StudioWorkspaceBundle>;
  extraEligibleResume?: StudioResumeRecord | null;
}

export function ApplyAgentView({
  initialScenarios,
  initialOppScenarios,
  initialStudioScenarios,
  extraEligibleResume = null,
}: ApplyAgentViewProps) {
  const { notify } = useToast();
  const oppSession = useOpportunitySession(initialOppScenarios);
  const studioSession = useStudioSession(initialStudioScenarios);
  const sysSession = useSystemSession();
  const applySession = useApplyAgentSession(initialScenarios);

  const [activeTab, setActiveTab] = React.useState<"extension" | "library">("extension");

  const activeBundle = applySession.bundle ?? initialScenarios["complete-profile"];
  const activeOpp = oppSession.bundle ?? initialOppScenarios.active;
  const activeStudio = studioSession.bundle ?? initialStudioScenarios.active;

  const availableResumes = React.useMemo(() => {
    if (activeBundle.scenario === "multiple-eligible-resumes" && extraEligibleResume) {
      return [...activeStudio.resumes, extraEligibleResume];
    }
    return activeStudio.resumes;
  }, [activeStudio.resumes, activeBundle.scenario, extraEligibleResume]);

  const selectedResume =
    availableResumes.find((r) => r.id === activeBundle.selectedResumeId) ?? null;
  const selectedIsEligible = selectedResume ? canReleaseResumeRecord(selectedResume) : false;

  return (
    <WorkspaceShell
      pageTitle="MINI Apply Agent"
      breadcrumbGroup="Opportunities"
      candidate={activeOpp.candidate}
      jobs={projectDashboardJobsFromBundle(activeOpp)}
      resumes={activeOpp.resumes}
      notifications={
        sysSession.bundle ? sysSession.toShellNotifications() : activeOpp.notifications
      }
      onMarkAllNotificationsRead={sysSession.markAllNotificationsRead}
      isDevPreview={activeBundle.isIllustrativePreview}
    >
      <div className="space-y-6">
        {/* TOP HEADER & MODE BAR */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">
              <Wand2 className="mr-1 h-3 w-3" aria-hidden="true" />
              Guided Autofill Companion
            </Badge>
            <span className="text-foreground-secondary">
              Preview browser extension behavior with strict &gt;= 80% external ATS resume gating.
              No unattended submission.
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="apply-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="apply-scenario"
              value={activeBundle.scenario}
              onChange={(e) => applySession.switchScenario(e.target.value as ApplyAgentScenarioId)}
              className="h-8 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
            >
              {(Object.keys(APPLY_SCENARIO_LABELS) as ApplyAgentScenarioId[]).map((key) => (
                <option key={key} value={key}>
                  {APPLY_SCENARIO_LABELS[key]}
                </option>
              ))}
            </select>

            <Link
              href="/dev/apply-agent-demo"
              className="inline-flex h-8 items-center gap-1.5 rounded-md bg-accent-primary px-3 font-medium text-accent-foreground hover:opacity-95"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Open Interactive Demo
            </Link>
          </div>
        </div>

        {/* SUB-NAVIGATION TABS */}
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            size="sm"
            variant={activeTab === "extension" ? "primary" : "outline"}
            onClick={() => setActiveTab("extension")}
          >
            <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
            Browser Extension Visual Preview
          </Button>
          <Button
            type="button"
            size="sm"
            variant={activeTab === "library" ? "primary" : "outline"}
            onClick={() => setActiveTab("library")}
          >
            <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
            Application Answer Library ({activeBundle.answerLibrary.length})
          </Button>
        </div>

        {activeTab === "library" ? (
          <AnswerLibraryPanel
            entries={activeBundle.answerLibrary}
            onAdd={applySession.addAnswerLibraryEntry}
            onUpdate={applySession.updateAnswerLibraryEntry}
            onDelete={applySession.deleteAnswerLibraryEntry}
          />
        ) : (
          <div className="flex flex-col items-start gap-6 xl:flex-row">
            {/* SIMULATED APPLICATION PORTAL SURFACE */}
            <div className="w-full min-w-0 flex-1 space-y-5">
              <Card className="overflow-hidden border-border">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary px-4 py-2.5 text-xs">
                  <div className="flex min-w-0 flex-1 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-status-error/70" />
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-status-warning/70" />
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-status-success/70" />
                    <span className="ml-1 min-w-0 truncate rounded border border-border bg-card px-2.5 py-0.5 font-mono text-[11px] text-foreground-muted">
                      https://{activeBundle.detectedJob.websiteDomain}/careers/apply
                    </span>
                  </div>
                  <Badge variant="neutral" className="shrink-0 font-mono text-[10px]">
                    Workspace Preview
                  </Badge>
                </div>

                <div className="space-y-5 p-6 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
                    <div>
                      <p className="font-mono text-[10px] uppercase tracking-wider text-accent-secondary">
                        Target Application
                      </p>
                      <h2 className="mt-1 font-display text-xl font-bold text-foreground">
                        {activeBundle.detectedJob.jobTitle} — {activeBundle.detectedJob.companyName}
                      </h2>
                      <p className="text-foreground-secondary">
                        {activeBundle.detectedJob.location} • Match:{" "}
                        {activeBundle.detectedJob.matchPercentage}% Career Alignment
                      </p>
                    </div>
                    <Badge variant={activeBundle.autofillTriggered ? "success" : "info"}>
                      {activeBundle.autofillTriggered
                        ? "Fields Populated (Ready for Review)"
                        : "Awaiting Autofill Trigger"}
                    </Badge>
                  </div>

                  {/* LIVE MAPPED SUMMARY */}
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {activeBundle.fields.slice(0, 8).map((field) => (
                      <div
                        key={field.id}
                        className="rounded-lg border border-border bg-secondary/65 p-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-foreground-muted">{field.label}</span>
                          <span className="font-mono text-[10px] text-accent-secondary">
                            {field.status}
                          </span>
                        </div>
                        <p className="mt-1 truncate font-medium text-foreground">
                          {activeBundle.autofillTriggered || field.status === "Verified"
                            ? field.value || "Blank — awaiting manual entry"
                            : "Click Autofill This Form →"}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* RESUME ATTACHMENT SIMULATION PREVIEW */}
                  <div className="rounded-xl border border-border bg-secondary/75 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        Portal Resume Upload Slot
                      </span>
                      {selectedIsEligible ? (
                        <Badge variant="success">
                          <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                          Attached: {selectedResume?.title} ({selectedResume?.currentVersion})
                        </Badge>
                      ) : (
                        <Badge variant="error">
                          <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                          Blocked by &gt;= 80% External ATS Policy
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1.5 text-[11px] text-foreground-secondary">
                      {selectedIsEligible
                        ? "This resume version cleared every configured external ATS provider >= 80%."
                        : "Unvalidated drafts cannot be attached or uploaded through Apply Agent."}
                    </p>
                  </div>
                </div>
              </Card>

              <Card className="p-5 text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                  <h3 className="font-display text-sm font-bold text-foreground">
                    Switch Target Opportunity from Saved / Matched Queue
                  </h3>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeOpp.jobs
                    .filter((j) => !j.isExpired)
                    .slice(0, 4)
                    .map((job) => (
                      <Button
                        key={job.id}
                        type="button"
                        size="sm"
                        variant={activeBundle.detectedJob.jobId === job.id ? "primary" : "outline"}
                        onClick={() =>
                          applySession.selectDetectedJob({
                            jobId: job.id,
                            companyName: job.companyName,
                            jobTitle: job.jobTitle,
                            location: job.location,
                            matchPercentage: job.matchPercentage ?? 80,
                          })
                        }
                      >
                        {job.jobTitle} ({job.companyName})
                      </Button>
                    ))}
                </div>
              </Card>
            </div>

            {/* BROWSER EXTENSION SIDE PANEL (380-420px) */}
            <ApplyAgentSidePanel
              bundle={activeBundle}
              resumes={availableResumes}
              onAutofill={() => {
                applySession.triggerAutofill();
                notify({
                  tone: "success",
                  title: "Apply Agent autofilled verified fields",
                  description:
                    "Review missing entries and explicit confirmations before submitting manually.",
                });
              }}
              onSelectResume={(rid) => {
                applySession.selectResume(rid);
                notify({
                  tone: "success",
                  title: "Selected resume updated",
                  description: "Resume slot updated with ATS-validated release.",
                });
              }}
              onAttachResume={() =>
                notify({
                  tone: "success",
                  title: "Validated resume attached to preview",
                })
              }
              onUpdateField={applySession.updateField}
              onConfirmField={applySession.confirmField}
              onSaveToAnswerLibrary={(fld) => {
                applySession.addAnswerLibraryEntry({
                  question: fld.label,
                  answer: fld.value,
                  category: "Custom application questions",
                  sensitiveDeclaration: fld.group === "work-authorization",
                  reusePermitted: fld.group !== "work-authorization",
                });
                notify({
                  tone: "success",
                  title: "Saved to Answer Library",
                  description: fld.label,
                });
              }}
              onSaveProgress={() =>
                notify({
                  tone: "info",
                  title: "Application progress saved in session",
                  description: "Final portal submission stays under your manual control.",
                })
              }
              onTrackApplication={() =>
                notify({
                  tone: "success",
                  title: "Tracked in My Applications preview",
                  description: `${activeBundle.detectedJob.jobTitle} recorded without automatic submission.`,
                })
              }
            />
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
