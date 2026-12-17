"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Cpu,
  FilePlus2,
  History,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  WifiOff,
} from "lucide-react";

import { useCareerSession } from "@/components/features/career/career-session-context";
import { CandidateApprovalDialog } from "@/components/features/opportunities/candidate-approval-dialog";
import { ManualJobModal } from "@/components/features/opportunities/manual-job-modal";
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
import type { CareerScenarioId, CareerWorkspaceBundle } from "@/lib/career/types";
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import {
  EXPERIENCED_DEFAULT_SECTIONS,
  FRESHER_DEFAULT_SECTIONS,
  RESUME_POLICY_CONFIG,
  type LayoutFocusId,
  type ResumeTypeId,
  type StudioScenarioId,
  type StudioWorkspaceBundle,
} from "@/lib/studio/types";

const RESUME_TYPE_OPTIONS: Array<{
  id: ResumeTypeId;
  label: string;
  description: string;
}> = [
  {
    id: "fresher",
    label: "Fresher Resume",
    description:
      "Prioritizes Skills, Education, and Relevant Projects without fabricating formal employment.",
  },
  {
    id: "experienced",
    label: "Experienced Professional",
    description:
      "Leads with Core Skills and reverse-chronological Professional Experience framed by Google XYZ.",
  },
  {
    id: "career-transition",
    label: "Career Transition",
    description:
      "Highlights transferable technical skills and verified project outcomes alongside prior roles.",
  },
  {
    id: "internship",
    label: "Internship Resume",
    description:
      "Concise one-page structure tailored for early-career technical internships and coursework.",
  },
  {
    id: "job-specific",
    label: "Job-Specific Tailored",
    description:
      "Balances candidate-confirmed experience and role-specific JD alignment cleanly on one page.",
  },
];

const ABSTRACT_LAYOUTS: Array<{
  id: LayoutFocusId;
  label: string;
  rationale: string;
  weights: number[];
}> = [
  {
    id: "experience",
    label: "Experience Focused",
    rationale: "Best when multi-year roles directly prove mandatory engineering responsibilities.",
    weights: [85, 65, 95, 55],
  },
  {
    id: "skills",
    label: "Skills Focused",
    rationale: "Elevates verified technical stacks near the top for stack-heavy postings.",
    weights: [85, 95, 70, 55],
  },
  {
    id: "projects",
    label: "Project Focused",
    rationale: "Ideal for freshers or career switchers where verified builds showcase capability.",
    weights: [85, 70, 92, 60],
  },
  {
    id: "education",
    label: "Education Focused",
    rationale: "Highlights accredited degrees and transcripts for graduate engineering roles.",
    weights: [85, 65, 60, 95],
  },
  {
    id: "balanced",
    label: "Balanced Professional",
    rationale: "Even hierarchy across Summary, Core Skills, Work Experience, and Projects.",
    weights: [85, 80, 82, 75],
  },
];

interface ResumeBuilderViewProps {
  initialStudioScenarios: Record<StudioScenarioId, StudioWorkspaceBundle>;
  initialOppScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
  initialCareerScenarios: Record<CareerScenarioId, CareerWorkspaceBundle>;
}

export function ResumeBuilderView({
  initialStudioScenarios,
  initialOppScenarios,
  initialCareerScenarios,
}: ResumeBuilderViewProps) {
  const { notify } = useToast();
  const {
    bundle: studioBundle,
    switchScenario,
    selectedResumeId,
    setSelectedResumeId,
    resolveMissingInfo,
    updateResumeStructure,
    queueNewResumeDraft,
  } = useStudioSession(initialStudioScenarios);

  const oppSession = useOpportunitySession(initialOppScenarios);
  const careerSession = useCareerSession(initialCareerScenarios);

  const activeStudio = studioBundle ?? initialStudioScenarios.active;
  const activeOpp = oppSession.bundle ?? initialOppScenarios.active;
  const activeCareer = careerSession.bundle ?? initialCareerScenarios.active;
  const isOffline = activeStudio.connectionState !== "online";

  const acceptedApps = activeOpp.applications;
  const [selectedJobId, setSelectedJobId] = React.useState<string>(
    acceptedApps[0]?.jobId ?? "job-linear-labs"
  );
  const [resumeType, setResumeType] = React.useState<ResumeTypeId>("experienced");
  const [layoutFocus, setLayoutFocus] = React.useState<LayoutFocusId>("experience");
  const [missingAnswers, setMissingAnswers] = React.useState<Record<string, string>>({});
  const [manualOpen, setManualOpen] = React.useState(false);

  const selectedResume =
    activeStudio.resumes.find((r) => r.id === selectedResumeId) ?? activeStudio.resumes[0] ?? null;

  const selectedOppJob = activeOpp.jobs.find((j) => j.id === selectedJobId) ?? null;

  const unacceptedManualJobs = activeOpp.jobs.filter(
    (j) => j.isManualEntry && !acceptedApps.some((a) => a.jobId === j.id)
  );

  const handleQueueGeneration = () => {
    if (!selectedOppJob) return;
    const created = queueNewResumeDraft({
      targetJobId: selectedOppJob.id,
      targetCompany: selectedOppJob.companyName,
      targetRole: selectedOppJob.jobTitle,
      resumeType,
      layoutFocus,
    });
    notify({
      tone: "success",
      title: `Queued resume workflow (${created.targetCompany})`,
      description:
        "Draft remains strictly locked until AI generation and external >= 80% ATS validation complete.",
    });
  };

  const sectionOrderPreview =
    resumeType === "fresher" || resumeType === "internship"
      ? FRESHER_DEFAULT_SECTIONS
      : EXPERIENCED_DEFAULT_SECTIONS;

  const confirmedFactsCount = activeCareer.memoryRecords.filter(
    (r) =>
      r.confirmationStatus === "Candidate confirmed" || r.confirmationStatus === "Candidate entered"
  ).length;
  const docSupportedCount = activeCareer.memoryRecords.filter(
    (r) => r.confirmationStatus === "Document supported"
  ).length;
  const conflictCount = activeCareer.conflicts.filter((c) => c.resolution === "unresolved").length;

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
      pageTitle="Resume Builder"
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
      externalOverlayOpen={manualOpen}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Illustrative Resume Studio</Badge>
            <span className="text-foreground-secondary">
              No live AI generation, PDF/DOCX file writes, or external ATS submissions run yet.
              Unvalidated drafts stay strictly locked.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="builder-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="builder-scenario"
              value={activeStudio.scenario}
              onChange={(e) => switchScenario(e.target.value as StudioScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Workspace</option>
              <option value="no-accepted-jobs">No Accepted Jobs</option>
              <option value="fresher">Fresher Candidate</option>
              <option value="missing-info">Missing Information</option>
              <option value="generating">Resume Generation Pending</option>
              <option value="awaiting-validation">Awaiting External Validation</option>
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
            <span>Offline mode active — generation queueing and edits are disabled.</span>
          </div>
        )}

        {activeStudio.connectionState === "api-error" ? (
          <ErrorState
            title="Resume Studio unavailable"
            code="studio_unavailable"
            message="Unable to load Resume Builder workflow state right now."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <>
            <Card className="bg-hero-aura p-6">
              <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant="info">Single-Column • One Full Page Policy</Badge>
                    <Badge variant="neutral">Google XYZ Writing Standard</Badge>
                  </div>
                  <h2 className="font-display text-2xl font-bold text-foreground">
                    AI Resume Studio
                  </h2>
                  <p className="text-xs text-foreground-secondary">
                    Turn your verified career information into a personalized resume for your next
                    opportunity.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    disabled={
                      isOffline || !selectedOppJob || activeStudio.scenario === "no-accepted-jobs"
                    }
                    onClick={handleQueueGeneration}
                  >
                    <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                    Generate New Resume
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isOffline}
                    onClick={() => setManualOpen(true)}
                  >
                    <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Manual Job Entry
                  </Button>
                  <Link
                    href="/studio/resumes"
                    className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground hover:border-active"
                  >
                    <History className="h-3.5 w-3.5" aria-hidden="true" />
                    Resume History
                  </Link>
                </div>
              </div>
            </Card>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <Card className="p-5 xl:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-foreground">
                      1. Select Accepted Opportunity
                    </h3>
                    <p className="text-xs text-foreground-muted">
                      Only candidate-accepted roles initiate tailored generation. Saved or rejected
                      postings remain blocked until approved.
                    </p>
                  </div>
                  <Link
                    href="/jobs"
                    className="text-xs font-medium text-accent-secondary hover:underline"
                  >
                    Return to Job Discovery →
                  </Link>
                </div>

                {activeStudio.scenario === "no-accepted-jobs" || acceptedApps.length === 0 ? (
                  <div className="pt-5">
                    <EmptyState
                      icon={Sparkles}
                      title="No accepted opportunities ready for generation"
                      description="Accept an opportunity in Job Discovery or enter a manual JD and confirm the Candidate Approval Workflow first."
                      actionLabel="Explore Job Discovery"
                      onAction={() => {
                        if (typeof window !== "undefined") window.location.assign("/jobs");
                      }}
                    />
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {acceptedApps.map((app) => {
                      const job = activeOpp.jobs.find((j) => j.id === app.jobId);
                      const isSelected = selectedJobId === app.jobId;
                      return (
                        <button
                          key={app.id}
                          type="button"
                          onClick={() => setSelectedJobId(app.jobId)}
                          className={`w-full rounded-lg border p-4 text-left text-xs transition-colors ${
                            isSelected
                              ? "border-active bg-elevated"
                              : "border-border bg-secondary/75 hover:border-active/60"
                          }`}
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-display text-sm font-semibold text-foreground">
                                  {app.jobTitle}
                                </span>
                                <Badge variant="success">Approved • {app.status}</Badge>
                              </div>
                              <p className="mt-0.5 text-foreground-secondary">
                                {app.companyName} • {app.location}
                              </p>
                            </div>
                            <span className="font-mono text-[11px] text-accent-cyan">
                              {job?.matchPercentage !== null && job?.matchPercentage !== undefined
                                ? `${job.matchPercentage}% Career Match`
                                : "Manual JD"}
                            </span>
                          </div>
                          {job && (
                            <p className="mt-2 line-clamp-2 text-[11px] text-foreground-muted">
                              Skills: {job.keywords.join(", ")} • {job.experienceLevel}
                            </p>
                          )}
                        </button>
                      );
                    })}

                    {unacceptedManualJobs.length > 0 && (
                      <div className="rounded-lg border border-status-warning/35 bg-status-warning/10 p-3 text-xs">
                        <p className="font-semibold text-foreground">
                          Manual Job Descriptions Awaiting Candidate Approval
                        </p>
                        <div className="mt-2 space-y-2">
                          {unacceptedManualJobs.map((mj) => (
                            <div
                              key={mj.id}
                              className="flex flex-wrap items-center justify-between gap-2 rounded border border-border bg-card px-3 py-2"
                            >
                              <span>
                                {mj.jobTitle} — {mj.companyName}
                              </span>
                              <Button
                                type="button"
                                size="sm"
                                variant="secondary"
                                onClick={() => oppSession.openApprovalForJob(mj)}
                              >
                                Approve Before Generation
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </Card>

              <Card className="p-5 xl:col-span-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-foreground">
                      2. Verified Career Information Review
                    </h3>
                    <p className="text-xs text-foreground-muted">
                      Grounded strictly in Career Memory &amp; uploaded evidence
                    </p>
                  </div>
                  <div className="flex gap-2 text-xs">
                    <Link
                      href="/profile"
                      className="font-medium text-accent-secondary hover:underline"
                    >
                      Edit Profile
                    </Link>
                    <Link href="/memory" className="font-medium text-accent-cyan hover:underline">
                      Review Memory
                    </Link>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-2.5 text-xs">
                  <div className="rounded-lg border border-border bg-secondary p-3">
                    <p className="text-[11px] text-foreground-muted">Candidate-Confirmed</p>
                    <p className="mt-0.5 font-display text-lg font-bold text-status-success">
                      {confirmedFactsCount} records
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary p-3">
                    <p className="text-[11px] text-foreground-muted">Document-Supported</p>
                    <p className="mt-0.5 font-display text-lg font-bold text-accent-cyan">
                      {docSupportedCount} records
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary p-3">
                    <p className="text-[11px] text-foreground-muted">Education &amp; Projects</p>
                    <p className="mt-0.5 font-medium text-foreground">
                      {activeCareer.profile.education.length} Edu •{" "}
                      {activeCareer.profile.projects.length} Projects
                    </p>
                  </div>
                  <div className="rounded-lg border border-border bg-secondary p-3">
                    <p className="text-[11px] text-foreground-muted">Conflicts / Missing</p>
                    <p className="mt-0.5 font-medium text-status-warning">
                      {conflictCount} conflict •{" "}
                      {selectedResume?.missingInfoRequests.filter((m) => m.status === "pending")
                        .length ?? 0}{" "}
                      pending
                    </p>
                  </div>
                </div>

                <div className="mt-4 rounded-lg border border-border bg-secondary/75 p-3 text-xs">
                  <p className="font-semibold text-foreground">
                    Verified Skills &amp; Evidence Sources
                  </p>
                  <p className="mt-1 text-[11px] text-foreground-secondary">
                    {activeCareer.profile.skills.map((s) => s.name).join(" • ")}
                  </p>
                  <p className="mt-1.5 text-[11px] text-foreground-muted">
                    Certifications: {activeCareer.profile.certifications.length} • Achievements:{" "}
                    {activeCareer.profile.achievements.length} • Links:{" "}
                    {Object.values(activeCareer.profile.links).filter(Boolean).length}
                  </p>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <Card className="p-5 xl:col-span-6">
                <h3 className="font-display text-base font-semibold text-foreground">
                  3. Intelligent Resume Type &amp; Structure
                </h3>
                <p className="text-xs text-foreground-muted">
                  Academic projects remain strictly separated from formal employment; freshers never
                  receive artificial work history.
                </p>

                <div className="mt-4 space-y-2">
                  {RESUME_TYPE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setResumeType(opt.id);
                        if (selectedResume) {
                          updateResumeStructure(selectedResume.id, opt.id, layoutFocus);
                        }
                      }}
                      className={`w-full rounded-lg border p-3 text-left text-xs transition-colors ${
                        resumeType === opt.id
                          ? "border-active bg-elevated"
                          : "border-border bg-secondary/70 hover:border-active/60"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-foreground">{opt.label}</span>
                        {resumeType === opt.id && <Badge variant="accent">Selected</Badge>}
                      </div>
                      <p className="mt-1 text-[11px] text-foreground-secondary">
                        {opt.description}
                      </p>
                    </button>
                  ))}
                </div>

                <div className="mt-4 rounded-lg border border-border bg-secondary p-3.5 text-xs">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-foreground-muted">
                    Ordered Single-Column Structure ({resumeType})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {sectionOrderPreview.map((sec, idx) => (
                      <Badge key={sec} variant="neutral">
                        {idx + 1}. {sec}
                      </Badge>
                    ))}
                  </div>
                </div>
              </Card>

              <Card className="p-5 xl:col-span-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-semibold text-foreground">
                      4. AI Abstract Layout Framework
                    </h3>
                    <p className="text-xs text-foreground-muted">
                      Abstract wireframes only — unvalidated resume text is never displayed pre-ATS.
                    </p>
                  </div>
                  <Badge variant="neutral">Single-Column Only</Badge>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {ABSTRACT_LAYOUTS.map((layout) => {
                    const selected = layoutFocus === layout.id;
                    return (
                      <button
                        key={layout.id}
                        type="button"
                        onClick={() => {
                          setLayoutFocus(layout.id);
                          if (selectedResume) {
                            updateResumeStructure(selectedResume.id, resumeType, layout.id);
                          }
                        }}
                        className={`flex flex-col justify-between rounded-lg border p-3.5 text-left text-xs transition-colors ${
                          selected
                            ? "border-active bg-elevated"
                            : "border-border bg-secondary/70 hover:border-active/60"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-semibold text-foreground">{layout.label}</span>
                            {selected && <Badge variant="info">Active</Badge>}
                          </div>
                          <p className="mt-1 text-[11px] text-foreground-secondary">
                            {layout.rationale}
                          </p>
                        </div>

                        <div
                          aria-hidden="true"
                          className="mt-3 space-y-1.5 rounded border border-border bg-card p-2.5"
                        >
                          {layout.weights.map((widthPct, idx) => (
                            <div
                              key={idx}
                              className="h-2 rounded bg-accent-soft"
                              style={{ width: `${widthPct}%` }}
                            />
                          ))}
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="mt-4 rounded-lg border border-border bg-secondary p-3.5 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <ShieldCheck className="h-4 w-4 text-status-success" aria-hidden="true" />
                    <span>Google XYZ &amp; Mandatory Generation Guardrails</span>
                  </div>
                  <p className="mt-1 text-[11px] text-foreground-secondary">
                    Formula: {RESUME_POLICY_CONFIG.writingMethodology} • Preserved tokens:{" "}
                    {RESUME_POLICY_CONFIG.preservedTechnicalTokens.join(", ")}
                  </p>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <Card id="missing-info" className="p-5 xl:col-span-5">
                <div className="flex items-center justify-between gap-2 border-b border-border pb-3">
                  <div>
                    <h3 className="font-display text-base font-semibold text-foreground">
                      5. Missing Information &amp; Placeholders
                    </h3>
                    <p className="text-xs text-foreground-muted">
                      Unresolved placeholders block release cleanly without inventing metrics.
                    </p>
                  </div>
                  <Layers className="h-4 w-4 text-status-warning" aria-hidden="true" />
                </div>

                {!selectedResume || selectedResume.missingInfoRequests.length === 0 ? (
                  <div className="mt-4 rounded-lg border border-status-success/30 bg-status-success/10 p-4 text-xs text-foreground">
                    All required facts confirmed for{" "}
                    <span className="font-semibold">
                      {selectedResume?.title ?? "active context"}
                    </span>
                    . Zero unresolved placeholders.
                  </div>
                ) : (
                  <div className="mt-4 space-y-3">
                    {selectedResume.missingInfoRequests.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-lg border border-border bg-secondary p-3.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <span className="font-mono text-[10px] text-status-warning">
                            {req.placeholderToken}
                          </span>
                          <Badge
                            variant={
                              req.status === "pending"
                                ? "warning"
                                : req.status === "confirmed"
                                  ? "success"
                                  : "neutral"
                            }
                          >
                            {req.status === "optional_unavailable"
                              ? "Marked unavailable"
                              : req.status}
                          </Badge>
                        </div>
                        <p className="mt-1.5 font-medium text-foreground">{req.question}</p>
                        <p className="mt-0.5 text-[11px] text-foreground-muted">
                          Section: {req.targetSection} •{" "}
                          <Link
                            href={req.profileSectionHref}
                            className="text-accent-secondary hover:underline"
                          >
                            Update in My Profile
                          </Link>
                        </p>

                        {req.status === "pending" ? (
                          <div className="mt-3 space-y-2">
                            <input
                              type="text"
                              aria-label={`Response for ${req.placeholderToken}`}
                              placeholder="Enter verified fact or qualitative outcome..."
                              value={missingAnswers[req.id] ?? ""}
                              onChange={(e) =>
                                setMissingAnswers((prev) => ({
                                  ...prev,
                                  [req.id]: e.target.value,
                                }))
                              }
                              className="h-9 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
                            />
                            <div className="flex flex-wrap gap-2">
                              <Button
                                type="button"
                                size="sm"
                                disabled={isOffline || !(missingAnswers[req.id] ?? "").trim()}
                                onClick={() => {
                                  resolveMissingInfo(
                                    selectedResume.id,
                                    req.id,
                                    "confirmed",
                                    missingAnswers[req.id]
                                  );
                                  notify({
                                    tone: "success",
                                    title: "Information confirmed",
                                    description: `Resolved ${req.placeholderToken} in temporary state.`,
                                  });
                                }}
                              >
                                Confirm Information
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                disabled={isOffline}
                                onClick={() =>
                                  resolveMissingInfo(
                                    selectedResume.id,
                                    req.id,
                                    "optional_unavailable"
                                  )
                                }
                              >
                                Mark Unavailable
                              </Button>
                            </div>
                          </div>
                        ) : (
                          req.candidateInput && (
                            <p className="mt-2 rounded bg-card px-2.5 py-1.5 text-[11px] text-foreground-secondary">
                              Confirmed value: {req.candidateInput}
                            </p>
                          )
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </Card>

              <Card className="p-5 xl:col-span-7">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                  <div className="flex items-center gap-2.5">
                    <Cpu className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                    <div>
                      <h3 className="font-display text-base font-semibold text-foreground">
                        6. 12-Step Generation &amp; Validation Pipeline
                      </h3>
                      <p className="text-xs text-foreground-muted">
                        Tracks real backend states without fake timers or draft text exposure.
                      </p>
                    </div>
                  </div>

                  {activeStudio.resumes.length > 0 && (
                    <select
                      aria-label="Inspect resume workflow"
                      value={selectedResume?.id ?? ""}
                      onChange={(e) => setSelectedResumeId(e.target.value)}
                      className="h-8 rounded-md border border-border bg-secondary px-2 text-xs text-foreground"
                    >
                      {activeStudio.resumes.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.title} ({r.currentVersion})
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                {!selectedResume ? (
                  <p className="mt-4 text-xs text-foreground-muted">
                    Select an accepted job and click Generate New Resume to inspect pipeline steps.
                  </p>
                ) : (
                  <>
                    {!selectedResume.releasedContent && (
                      <div
                        role="status"
                        className="mt-4 flex items-center gap-2 rounded-lg border border-status-warning/35 bg-status-warning/10 p-3 text-xs text-foreground"
                      >
                        <Lock className="h-4 w-4 shrink-0 text-status-warning" aria-hidden="true" />
                        <span>
                          Draft content for {selectedResume.title} ({selectedResume.currentVersion})
                          remains locked and hidden during processing until every external ATS
                          website passes &gt;= 80%.
                        </span>
                      </div>
                    )}

                    <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {selectedResume.generationSteps.map((step) => (
                        <div
                          key={step.order}
                          className="rounded-lg border border-border bg-secondary/75 p-3 text-xs"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-foreground">
                              {step.order}. {step.label}
                            </span>
                            <Badge
                              variant={
                                step.status === "Completed"
                                  ? "success"
                                  : step.status === "Running"
                                    ? "info"
                                    : step.status === "Awaiting candidate input" ||
                                        step.status === "Retrying"
                                      ? "warning"
                                      : step.status === "Failed" ||
                                          step.status === "Temporarily unavailable"
                                        ? "error"
                                        : "neutral"
                              }
                            >
                              {step.status === "Completed" && (
                                <CheckCircle2 className="mr-1 h-3 w-3" aria-hidden="true" />
                              )}
                              {step.status === "Awaiting candidate input" && (
                                <AlertTriangle className="mr-1 h-3 w-3" aria-hidden="true" />
                              )}
                              {step.status === "Pending" && (
                                <Clock className="mr-1 h-3 w-3" aria-hidden="true" />
                              )}
                              {step.status}
                            </Badge>
                          </div>
                          <p className="mt-1 text-[11px] text-foreground-muted">{step.detail}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </Card>
            </div>
          </>
        )}
      </div>

      <ManualJobModal open={manualOpen} onClose={() => setManualOpen(false)} />
      <CandidateApprovalDialog />
    </WorkspaceShell>
  );
}
