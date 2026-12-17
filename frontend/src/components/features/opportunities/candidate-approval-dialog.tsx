"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Clock,
  Cpu,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { useOpportunitySession } from "@/components/features/opportunities/opportunity-session-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";

const FUTURE_RESUME_PIPELINE_STEPS = [
  "1. Job description analysis",
  "2. Career memory retrieval",
  "3. Candidate fact verification",
  "4. Intelligent resume layout selection",
  "5. Personalized resume generation",
  "6. Resume Roaster analysis",
  "7. AI resume improvement",
  "8. One-page formatting validation",
  "9. External ATS checking",
  "10. Validated resume release",
] as const;

export function CandidateApprovalDialog() {
  const { notify } = useToast();
  const { bundle, approvalJob, closeApprovalDialog, acceptOpportunity, toggleSave } =
    useOpportunitySession();

  if (!approvalJob || !bundle) return null;

  const isOffline = bundle.connectionState !== "online";
  const alreadyAccepted = bundle.applications.some((app) => app.jobId === approvalJob.id);
  const isSaved = Boolean(bundle.savedJobs[approvalJob.id]);
  const missingItems = [
    ...approvalJob.missingSkills.map((s) => `Skill gap: ${s}`),
    ...approvalJob.missingInformation,
    ...approvalJob.unmetMandatoryRequirements.map((r) => `Mandatory gap: ${r}`),
  ];

  const handleConfirm = () => {
    const result = acceptOpportunity(approvalJob.id);
    if (result.created) {
      notify({
        tone: "success",
        title: `Approved (${approvalJob.companyName})`,
        description:
          "Added to My Applications as Accepted. Resume generation triggers once AI & ATS integrations are connected.",
      });
      closeApprovalDialog();
    } else if (result.reason === "already_accepted") {
      notify({
        tone: "info",
        title: "Already accepted",
        description:
          "Duplicate acceptance prevented — this opportunity is already in My Applications.",
      });
      closeApprovalDialog();
    } else if (result.reason === "expired") {
      notify({
        tone: "error",
        title: "Expired opportunity",
        description: "Expired postings cannot initiate resume generation workflows.",
      });
    }
  };

  const handleSaveLater = () => {
    if (!isSaved) {
      toggleSave(approvalJob.id);
    }
    notify({
      tone: "info",
      title: isSaved ? "Already in Saved Jobs" : "Saved for later",
      description: `${approvalJob.jobTitle} remains unapproved until you confirm.`,
    });
    closeApprovalDialog();
  };

  return (
    <Dialog open={Boolean(approvalJob)} onOpenChange={closeApprovalDialog}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              Candidate Approval Workflow
            </Badge>
            <Badge variant="warning">
              <Clock className="h-3 w-3" aria-hidden="true" />
              Resume Generation Integration Pending
            </Badge>
          </div>
          <DialogTitle className="pt-1">
            {approvalJob.jobTitle} — {approvalJob.companyName}
          </DialogTitle>
          <DialogDescription>
            Confirm before queueing this opportunity. MINI never generates a resume automatically,
            never invents career facts, and never releases an unvalidated resume.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4 text-xs">
          {approvalJob.isExpired && (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-lg border border-status-error/40 bg-status-error/10 p-3 text-status-error"
            >
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                This opportunity has expired ({approvalJob.deadline ?? "deadline passed"}). Resume
                generation cannot be initiated.
              </span>
            </div>
          )}

          {alreadyAccepted && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-lg border border-status-info/40 bg-status-info/10 p-3 text-foreground"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-status-info" aria-hidden="true" />
              <span>
                This role is already accepted in My Applications. Duplicate approval records are
                prevented automatically.
              </span>
            </div>
          )}

          <div className="rounded-lg border border-border bg-secondary p-4">
            <p className="font-mono text-[10px] uppercase tracking-wider text-foreground-muted">
              Role &amp; Job Description Summary
            </p>
            <p className="mt-1.5 leading-relaxed text-foreground-secondary">
              {approvalJob.description}
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2 text-[11px] text-foreground-muted">
              <span>Location: {approvalJob.location}</span>
              <span>• {approvalJob.workArrangement}</span>
              <span>• Source: {approvalJob.sourcePlatform}</span>
              <span>• Salary: {approvalJob.salaryDisplay ?? "Not disclosed"}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-lg border border-border bg-secondary p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  Career Match &amp; Verified Facts
                </span>
                <Badge variant="info">
                  {approvalJob.matchPercentage !== null
                    ? `${approvalJob.matchPercentage}% Match`
                    : "Match Pending"}
                </Badge>
              </div>
              <p className="mt-1 text-[11px] text-foreground-muted">
                Career match reflects profile alignment only (distinct from external ATS scores).
              </p>
              <ul className="mt-2.5 space-y-1.5 text-foreground-secondary">
                {approvalJob.relevantExperience.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-success"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
                {approvalJob.relevantProjects.map((item) => (
                  <li key={item} className="flex items-start gap-1.5">
                    <Cpu
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-cyan"
                      aria-hidden="true"
                    />
                    <span>{item}</span>
                  </li>
                ))}
                {approvalJob.relevantExperience.length === 0 &&
                  approvalJob.relevantProjects.length === 0 && (
                    <li className="text-foreground-muted">
                      No confirmed Career Memory facts matched yet — complete My Profile first.
                    </li>
                  )}
              </ul>
            </div>

            <div className="rounded-lg border border-border bg-secondary p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  Missing Information &amp; Gaps
                </span>
                <Badge variant={missingItems.length > 0 ? "warning" : "success"}>
                  {missingItems.length} item(s)
                </Badge>
              </div>
              {missingItems.length === 0 ? (
                <p className="mt-2 text-foreground-secondary">
                  All key skills and details align with your current profile records.
                </p>
              ) : (
                <ul className="mt-2.5 space-y-1.5 text-foreground-secondary">
                  {missingItems.map((gap) => (
                    <li key={gap} className="flex items-start gap-1.5">
                      <AlertTriangle
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning"
                        aria-hidden="true"
                      />
                      <span>{gap}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-center gap-2 font-semibold text-foreground">
              <ShieldCheck className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
              <span>Expected Future Resume Generation &amp; External ATS Workflow</span>
            </div>
            <p className="mt-1 text-[11px] text-foreground-muted">
              Confirmed approvals demonstrate the queued state in development mode only. No fake
              resumes or artificial ATS scores are produced.
            </p>
            <div className="mt-3 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
              {FUTURE_RESUME_PIPELINE_STEPS.map((step) => (
                <div
                  key={step}
                  className="rounded border border-border bg-secondary/70 px-2.5 py-1.5 text-[11px] text-foreground-secondary"
                >
                  {step}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/profile"
              onClick={closeApprovalDialog}
              className="inline-flex h-9 items-center rounded-md border border-border bg-secondary px-3 text-xs font-medium text-foreground hover:border-active"
            >
              Review profile
            </Link>
            <Button type="button" size="sm" variant="outline" onClick={handleSaveLater}>
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
              Save for later
            </Button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" size="sm" variant="ghost" onClick={closeApprovalDialog}>
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={isOffline || approvalJob.isExpired || alreadyAccepted}
              onClick={handleConfirm}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {alreadyAccepted ? "Already Accepted" : "Confirm and generate resume"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
