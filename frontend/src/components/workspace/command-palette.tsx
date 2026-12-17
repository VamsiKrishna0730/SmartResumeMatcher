"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Briefcase, FileCheck2, Search } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ALL_WORKSPACE_ITEMS } from "@/components/workspace/navigation-config";
import {
  canExposeResumeContent,
  type JobOpportunity,
  type ResumeOverviewItem,
} from "@/lib/dashboard/types";

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  jobs: JobOpportunity[];
  resumes: ResumeOverviewItem[];
  onSelectJob: (job: JobOpportunity) => void;
}

export function CommandPalette({
  open,
  onOpenChange,
  jobs,
  resumes,
  onSelectJob,
}: CommandPaletteProps) {
  const router = useRouter();
  const [query, setQuery] = React.useState("");

  React.useEffect(() => {
    if (!open) {
      setQuery("");
    }
  }, [open]);

  const normalized = query.trim().toLowerCase();

  const matchedNav = ALL_WORKSPACE_ITEMS.filter((item) =>
    item.label.toLowerCase().includes(normalized)
  ).slice(0, 6);

  const matchedJobs = jobs
    .filter(
      (job) =>
        job.jobTitle.toLowerCase().includes(normalized) ||
        job.companyName.toLowerCase().includes(normalized) ||
        job.matchingSkills.some((s) => s.toLowerCase().includes(normalized))
    )
    .slice(0, 3);

  // Strict ATS protection: never expose unvalidated resume entries in search
  const releasedResumes = resumes
    .filter((item) => canExposeResumeContent(item))
    .filter(
      (item) =>
        item.title.toLowerCase().includes(normalized) ||
        item.targetCompany.toLowerCase().includes(normalized) ||
        item.targetRole.toLowerCase().includes(normalized)
    )
    .slice(0, 3);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl p-0">
        <DialogHeader className="sr-only">
          <DialogTitle>Command Palette</DialogTitle>
          <DialogDescription>
            Search navigation routes, matched opportunities, and validated resumes.
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <Search className="h-4 w-4 text-foreground-muted" aria-hidden="true" />
          <input
            autoFocus
            type="text"
            aria-label="Search MINI workspace"
            placeholder="Search pages, matched jobs, or validated resumes..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="w-full bg-transparent text-sm text-foreground placeholder:text-foreground-muted focus:outline-none"
          />
          <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px] text-foreground-muted">
            ESC
          </kbd>
        </div>

        <div className="max-h-[380px] space-y-4 overflow-y-auto p-4">
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
              Navigation
            </p>
            {matchedNav.length === 0 ? (
              <p className="text-xs text-foreground-muted">No matching routes.</p>
            ) : (
              matchedNav.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => {
                      onOpenChange(false);
                      router.push(item.href);
                    }}
                    className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-foreground-secondary transition-colors hover:bg-elevated hover:text-foreground"
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                      <span>{item.label}</span>
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-foreground-muted" />
                  </button>
                );
              })
            )}
          </div>

          {matchedJobs.length > 0 && (
            <div className="space-y-1.5 border-t border-border pt-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
                Matched Opportunities (Illustrative)
              </p>
              {matchedJobs.map((job) => (
                <button
                  key={job.id}
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    onSelectJob(job);
                  }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-foreground-secondary transition-colors hover:bg-elevated hover:text-foreground"
                >
                  <span className="flex items-center gap-2.5">
                    <Briefcase className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                    <span>
                      {job.jobTitle} · {job.companyName}
                    </span>
                  </span>
                  <Badge variant="accent">{job.matchPercentage}% Match</Badge>
                </button>
              ))}
            </div>
          )}

          {releasedResumes.length > 0 && (
            <div className="space-y-1.5 border-t border-border pt-3">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
                Validated Resumes (&gt;= 80% ATS)
              </p>
              {releasedResumes.map((resume) => (
                <button
                  key={resume.id}
                  type="button"
                  onClick={() => {
                    onOpenChange(false);
                    router.push("/studio/resumes");
                  }}
                  className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-foreground-secondary transition-colors hover:bg-elevated hover:text-foreground"
                >
                  <span className="flex items-center gap-2.5">
                    <FileCheck2 className="h-4 w-4 text-status-success" aria-hidden="true" />
                    <span>
                      {resume.title} ({resume.version})
                    </span>
                  </span>
                  <Badge variant="success">{resume.validationStatus}</Badge>
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
