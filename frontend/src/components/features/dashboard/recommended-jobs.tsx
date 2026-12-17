"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Bookmark,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Sparkles,
  ThumbsDown,
  X,
} from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useToast } from "@/components/ui/toast";
import type { JobOpportunity } from "@/lib/dashboard/types";

interface RecommendedJobsProps {
  jobs: JobOpportunity[];
  selectedJob: JobOpportunity | null;
  onSelectJob: (job: JobOpportunity | null) => void;
  onToggleSave: (jobId: string) => void;
  onRejectJob: (jobId: string) => void;
  onAcceptOpportunity?: (jobId: string) => void;
}

export function RecommendedJobs({
  jobs,
  selectedJob,
  onSelectJob,
  onToggleSave,
  onRejectJob,
  onAcceptOpportunity,
}: RecommendedJobsProps) {
  const { notify } = useToast();
  const [filterMode, setFilterMode] = React.useState<"all" | "remote" | "hybrid" | "high-match">(
    "all"
  );
  const [sortBy, setSortBy] = React.useState<"match" | "recent">("match");

  React.useEffect(() => {
    if (!selectedJob) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onSelectJob(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedJob, onSelectJob]);

  const filtered = jobs
    .filter((job) => {
      if (filterMode === "remote") return job.workArrangement === "Remote";
      if (filterMode === "hybrid") return job.workArrangement === "Hybrid";
      if (filterMode === "high-match") return job.matchPercentage >= 90;
      return true;
    })
    .sort((a, b) =>
      sortBy === "match"
        ? b.matchPercentage - a.matchPercentage
        : a.postedSortOrder - b.postedSortOrder
    );

  const handleAcceptPreview = (job: JobOpportunity) => {
    if (onAcceptOpportunity) {
      onAcceptOpportunity(job.id);
      return;
    }
    notify({
      tone: "info",
      title: `Approval preview recorded (${job.companyName})`,
      description:
        "Real resume generation and external ATS validation will trigger once backend AI & ATS integrations are connected.",
    });
  };

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-display text-lg font-semibold text-foreground">
              Recommended for You
            </h3>
            <Badge variant="neutral" className="font-mono text-[10px]">
              Career Match ≠ External ATS
            </Badge>
          </div>
          <p className="mt-0.5 text-xs text-foreground-secondary">
            Ranked from verified Career Memory alignment. Resume generation starts only after
            acceptance.
          </p>
        </div>

        <Link
          href="/jobs"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-secondary hover:underline"
        >
          View all opportunities
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter recommended jobs">
          {(
            [
              { id: "all", label: "All" },
              { id: "remote", label: "Remote" },
              { id: "hybrid", label: "Hybrid" },
              { id: "high-match", label: "90%+ Match" },
            ] as const
          ).map((pill) => (
            <button
              key={pill.id}
              type="button"
              onClick={() => setFilterMode(pill.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                filterMode === pill.id
                  ? "bg-accent-primary text-accent-foreground"
                  : "bg-secondary text-foreground-secondary hover:text-foreground"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="recommended-sort" className="text-foreground-muted">
            Sort:
          </label>
          <select
            id="recommended-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as "match" | "recent")}
            className="h-8 rounded-md border border-border bg-secondary px-2 text-xs text-foreground focus:border-active focus:outline-none"
          >
            <option value="match">Highest Match</option>
            <option value="recent">Most Recent</option>
          </select>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title="No matching opportunities right now"
            description="Complete your profile skills and job preferences or adjust filters to see matched opportunities."
            actionLabel={filterMode !== "all" ? "Reset filter" : "Discover Jobs"}
            onAction={() => {
              if (filterMode !== "all") setFilterMode("all");
            }}
          />
        ) : (
          filtered.map((job) => (
            <div
              key={job.id}
              className="rounded-lg border border-border bg-secondary/70 p-4 transition-colors duration-fast hover:border-active"
            >
              <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-active/40 bg-accent-soft font-display text-sm font-bold text-accent-secondary">
                    {job.companyInitials}
                  </div>
                  <div className="space-y-1">
                    <h4 className="font-display text-base font-semibold text-foreground">
                      {job.jobTitle}
                    </h4>
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-foreground-secondary">
                      <span className="font-medium text-foreground">{job.companyName}</span>
                      <span className="inline-flex items-center gap-1 text-foreground-muted">
                        <MapPin className="h-3 w-3" aria-hidden="true" />
                        {job.location}
                      </span>
                      <span>• {job.employmentType}</span>
                      {job.salaryRange && (
                        <span className="font-mono text-[11px] text-foreground">
                          • {job.salaryRange}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-start">
                  <div className="text-right">
                    <p className="font-mono text-[10px] uppercase text-foreground-muted">
                      Career Match
                    </p>
                    <p className="text-[11px] text-foreground-secondary">
                      {job.source} • {job.postedDate}
                    </p>
                  </div>
                  <ProgressRing
                    value={job.matchPercentage}
                    size={50}
                    strokeWidth={4}
                    tone={job.matchPercentage >= 90 ? "cyan" : "accent"}
                    label={`Career match ${job.matchPercentage}%`}
                  />
                </div>
              </div>

              <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
                <Badge variant="info">{job.workArrangement}</Badge>
                {job.matchingSkills.slice(0, 4).map((skill) => (
                  <Badge key={skill} variant="success">
                    {skill}
                  </Badge>
                ))}
                {job.missingSkills.map((skill) => (
                  <Badge key={skill} variant="warning">
                    Missing: {skill}
                  </Badge>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5 border-t border-border pt-3">
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant={job.saved ? "secondary" : "outline"}
                    onClick={() => onToggleSave(job.id)}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${job.saved ? "text-accent-secondary" : ""}`}
                      aria-hidden="true"
                    />
                    {job.saved ? "Saved" : "Save"}
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => onSelectJob(job)}>
                    View Details
                  </Button>
                </div>

                <Button type="button" size="sm" onClick={() => handleAcceptPreview(job)}>
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Accept Opportunity
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedJob && (
        <div
          className="fixed inset-0 z-modal flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={`Opportunity details: ${selectedJob.jobTitle}`}
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => onSelectJob(null)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-border bg-card shadow-elevated">
            <div className="flex items-start justify-between gap-4 border-b border-border p-5">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="accent">{selectedJob.matchPercentage}% Career Match</Badge>
                  <Badge variant="neutral">Source: {selectedJob.source}</Badge>
                </div>
                <h3 className="font-display text-xl font-bold text-foreground">
                  {selectedJob.jobTitle}
                </h3>
                <p className="text-xs text-foreground-secondary">
                  {selectedJob.companyName} • {selectedJob.location} ({selectedJob.workArrangement})
                </p>
              </div>
              <button
                type="button"
                aria-label="Close job detail drawer"
                onClick={() => onSelectJob(null)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-5 text-sm">
              <div className="rounded-lg border border-active/40 bg-accent-soft p-4">
                <p className="font-mono text-[11px] uppercase tracking-wider text-accent-secondary">
                  Explainable Match Summary (Not External ATS Score)
                </p>
                <p className="mt-1.5 text-xs leading-relaxed text-foreground">
                  {selectedJob.matchExplanation}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-border bg-secondary p-3.5">
                  <p className="text-xs font-semibold text-foreground">Matching Skills</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedJob.matchingSkills.map((skill) => (
                      <Badge key={skill} variant="success">
                        {skill}
                      </Badge>
                    ))}
                  </div>
                </div>
                <div className="rounded-md border border-border bg-secondary p-3.5">
                  <p className="text-xs font-semibold text-foreground">Missing Qualifications</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {selectedJob.missingSkills.length === 0 ? (
                      <span className="text-xs text-foreground-muted">None identified</span>
                    ) : (
                      selectedJob.missingSkills.map((skill) => (
                        <Badge key={skill} variant="warning">
                          {skill}
                        </Badge>
                      ))
                    )}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="font-display text-sm font-semibold text-foreground">
                  Job Description
                </h4>
                <p className="text-xs leading-relaxed text-foreground-secondary">
                  {selectedJob.description}
                </p>
              </div>

              <div className="space-y-2">
                <h4 className="font-display text-sm font-semibold text-foreground">
                  Responsibilities
                </h4>
                <ul className="space-y-1.5 text-xs text-foreground-secondary">
                  {selectedJob.responsibilities.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-cyan" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2">
                <h4 className="font-display text-sm font-semibold text-foreground">
                  Required Qualifications
                </h4>
                <ul className="space-y-1.5 text-xs text-foreground-secondary">
                  {selectedJob.requiredQualifications.map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <ExternalLink className="mt-0.5 h-3.5 w-3.5 shrink-0 text-foreground-muted" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border bg-secondary/50 p-4">
              <div className="flex items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => onToggleSave(selectedJob.id)}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {selectedJob.saved ? "Saved" : "Save for later"}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    onRejectJob(selectedJob.id);
                    onSelectJob(null);
                  }}
                >
                  <ThumbsDown className="h-3.5 w-3.5" />
                  Reject
                </Button>
              </div>
              <Button type="button" size="sm" onClick={() => handleAcceptPreview(selectedJob)}>
                Accept &amp; Generate Resume
              </Button>
            </div>
          </aside>
        </div>
      )}
    </Card>
  );
}
