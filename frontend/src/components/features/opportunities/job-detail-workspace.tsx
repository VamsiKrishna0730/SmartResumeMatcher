"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Flag,
  MapPin,
  Sparkles,
  ThumbsDown,
  Wand2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useToast } from "@/components/ui/toast";
import type { OpportunityJob } from "@/lib/opportunities/types";

interface JobDetailWorkspaceProps {
  job: OpportunityJob;
  isSaved: boolean;
  isAccepted: boolean;
  isRejected: boolean;
  isOffline?: boolean;
  onAccept: (job: OpportunityJob) => void;
  onToggleSave: (jobId: string) => void;
  onReject: (jobId: string) => void;
  onReportExpired: (jobId: string) => void;
}

export function JobDetailWorkspace({
  job,
  isSaved,
  isAccepted,
  isRejected,
  isOffline = false,
  onAccept,
  onToggleSave,
  onReject,
  onReportExpired,
}: JobDetailWorkspaceProps) {
  const { notify } = useToast();

  const handleCopyLink = async () => {
    const linkToCopy =
      job.applicationUrl ??
      (typeof window !== "undefined" ? `${window.location.origin}/jobs?job=${job.id}` : "");
    try {
      if (navigator?.clipboard?.writeText) {
        await navigator.clipboard.writeText(linkToCopy);
      }
      notify({
        tone: "success",
        title: "Job link copied",
        description: job.applicationUrl
          ? "Original posting link copied to clipboard."
          : "Workspace reference link copied (external URL not provided).",
      });
    } catch {
      notify({
        tone: "info",
        title: "Copy unavailable",
        description: "Clipboard permission is restricted in this browser context.",
      });
    }
  };

  const experienceLabel =
    job.minExperienceYears === null
      ? `${job.experienceLevel} (Years not disclosed)`
      : job.maxExperienceYears !== null
        ? `${job.experienceLevel} • ${job.minExperienceYears}–${job.maxExperienceYears} yrs`
        : `${job.experienceLevel} • ${job.minExperienceYears}+ yrs`;

  return (
    <div className="space-y-5 text-xs">
      <div className="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-3">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-active/40 bg-accent-soft font-display text-sm font-bold text-accent-secondary">
            {job.companyInitials}
          </div>
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              {job.isExpired && <Badge variant="error">Expired Opportunity</Badge>}
              {isAccepted && <Badge variant="success">Accepted</Badge>}
              {isRejected && <Badge variant="neutral">Dismissed</Badge>}
              {job.isManualEntry && <Badge variant="accent">Manual Entry</Badge>}
              {job.duplicateSources && job.duplicateSources.length > 1 && (
                <Badge variant="info">Duplicate group ({job.duplicateSources.join(" + ")})</Badge>
              )}
            </div>
            <h2 className="font-display text-xl font-bold text-foreground">{job.jobTitle}</h2>
            <p className="font-medium text-foreground-secondary">{job.companyName}</p>
            <p className="text-[11px] text-foreground-muted">{job.companySummary}</p>
          </div>
        </div>

        <div className="flex items-center gap-3 self-start">
          <div className="text-right">
            <p className="font-mono text-[10px] uppercase text-foreground-muted">Career Match</p>
            <p className="text-[11px] text-foreground-secondary">Match ≠ External ATS</p>
          </div>
          {job.matchPercentage !== null ? (
            <ProgressRing
              value={job.matchPercentage}
              size={54}
              strokeWidth={4}
              tone={job.matchPercentage >= 90 ? "cyan" : "accent"}
              label={`Career match ${job.matchPercentage}%`}
            />
          ) : (
            <Badge variant="neutral">Pending</Badge>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div className="rounded-lg border border-border bg-secondary p-3">
          <p className="font-mono text-[10px] uppercase text-foreground-muted">
            Location &amp; Mode
          </p>
          <p className="mt-1 flex items-center gap-1 font-medium text-foreground">
            <MapPin className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
            {job.location} • {job.workArrangement}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-secondary p-3">
          <p className="font-mono text-[10px] uppercase text-foreground-muted">
            Compensation &amp; Type
          </p>
          <p className="mt-1 font-medium text-foreground">
            {job.salaryDisplay ?? "Not disclosed"} • {job.employmentType}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-secondary p-3">
          <p className="font-mono text-[10px] uppercase text-foreground-muted">
            Experience &amp; Authorization
          </p>
          <p className="mt-1 font-medium text-foreground">{experienceLabel}</p>
          <p className="mt-0.5 text-[11px] text-foreground-muted">
            {job.workAuthorizationRequirement ?? "Work authorization not disclosed"}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-secondary p-3">
          <p className="font-mono text-[10px] uppercase text-foreground-muted">
            Source &amp; Deadline
          </p>
          <p className="mt-1 font-medium text-foreground">
            {job.sourcePlatform} ({job.sourceChannelName})
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-[11px] text-foreground-muted">
            <Clock className="h-3 w-3" aria-hidden="true" />
            Deadline: {job.deadline ?? "Not disclosed"} • Posted {job.postedDate}
          </p>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-secondary p-4">
        <p className="font-semibold text-foreground">Candidate Matching Explanation</p>
        <p className="mt-1 leading-relaxed text-foreground-secondary">{job.matchExplanation}</p>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {job.matchingSkills.map((skill) => (
            <Badge key={skill} variant="success">
              Matched: {skill}
            </Badge>
          ))}
          {job.missingSkills.map((skill) => (
            <Badge key={skill} variant="warning">
              Missing: {skill}
            </Badge>
          ))}
          {job.unmetMandatoryRequirements.map((req) => (
            <Badge key={req} variant="error">
              Unmet mandatory: {req}
            </Badge>
          ))}
        </div>
      </div>

      <div className="space-y-3">
        <div>
          <h3 className="font-display text-sm font-semibold text-foreground">Job Description</h3>
          <p className="mt-1 leading-relaxed text-foreground-secondary">{job.description}</p>
        </div>

        {job.responsibilities.length > 0 && (
          <div>
            <h4 className="font-display text-xs font-semibold uppercase tracking-wider text-foreground-muted">
              Responsibilities
            </h4>
            <ul className="mt-1.5 space-y-1 text-foreground-secondary">
              {job.responsibilities.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent-secondary" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-card p-3">
            <p className="font-semibold text-foreground">Mandatory Qualifications</p>
            {job.mandatoryQualifications.length === 0 ? (
              <p className="mt-1 text-foreground-muted">Not separately listed.</p>
            ) : (
              <ul className="mt-1.5 space-y-1 text-foreground-secondary">
                {job.mandatoryQualifications.map((q) => (
                  <li key={q} className="flex items-start gap-1.5">
                    <CheckCircle2
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-cyan"
                      aria-hidden="true"
                    />
                    <span>{q}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-lg border border-border bg-card p-3">
            <p className="font-semibold text-foreground">Preferred &amp; Benefits</p>
            {job.preferredQualifications.length === 0 && job.benefits.length === 0 ? (
              <p className="mt-1 text-foreground-muted">Not disclosed.</p>
            ) : (
              <ul className="mt-1.5 space-y-1 text-foreground-secondary">
                {job.preferredQualifications.map((q) => (
                  <li key={q}>• {q}</li>
                ))}
                {job.benefits.map((b) => (
                  <li key={b} className="text-foreground-muted">
                    Benefit: {b}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {job.isExpired && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-lg border border-status-error/40 bg-status-error/10 p-3 text-status-error"
        >
          <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            This opportunity is marked expired. Acceptance and resume generation actions are
            disabled.
          </span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            disabled={isOffline || job.isExpired}
            onClick={() => onAccept(job)}
          >
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            {isAccepted ? "Accepted (View Workflow)" : "Accept and generate resume"}
          </Button>

          <Button
            type="button"
            size="sm"
            variant={isSaved ? "secondary" : "outline"}
            disabled={isOffline}
            onClick={() => onToggleSave(job.id)}
          >
            <Bookmark
              className={`h-3.5 w-3.5 ${isSaved ? "text-accent-secondary" : ""}`}
              aria-hidden="true"
            />
            {isSaved ? "Saved" : "Save for later"}
          </Button>

          {!job.isExpired && !isOffline && (
            <Link
              href={`/apply-agent?job=${job.id}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-active/40 bg-accent-soft px-3 text-xs font-semibold text-accent-secondary transition-colors hover:border-active"
            >
              <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
              Prepare Application
            </Link>
          )}

          {!isRejected && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={isOffline}
              onClick={() => onReject(job.id)}
            >
              <ThumbsDown className="h-3.5 w-3.5" aria-hidden="true" />
              Reject opportunity
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {job.applicationUrl ? (
            <a
              href={job.applicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-secondary px-2.5 text-[11px] font-medium text-foreground hover:border-active"
            >
              View original posting
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          ) : (
            <span className="inline-flex h-8 items-center rounded-md border border-border bg-secondary px-2.5 text-[11px] text-foreground-muted">
              Original URL not provided
            </span>
          )}

          <Button type="button" size="sm" variant="outline" onClick={handleCopyLink}>
            <Copy className="h-3 w-3" aria-hidden="true" />
            Copy job link
          </Button>

          {!job.isExpired && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={isOffline}
              onClick={() => onReportExpired(job.id)}
            >
              <Flag className="h-3 w-3" aria-hidden="true" />
              Report expired
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
