"use client";

import Link from "next/link";
import { ArrowRight, Download, Eye, FileText, Lock } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import {
  canExposeResumeContent,
  type ResumeOverviewItem,
  type ResumeValidationStatus,
} from "@/lib/dashboard/types";

interface ResumeOverviewWidgetProps {
  resumes: ResumeOverviewItem[];
}

function getStatusVariant(
  status: ResumeValidationStatus
): "success" | "warning" | "error" | "info" | "neutral" {
  switch (status) {
    case "Validated":
    case "Ready to download":
      return "success";
    case "Validation failed":
    case "Validation unavailable":
      return "error";
    case "Awaiting external validation":
      return "warning";
    case "Generating":
    case "Analyzing":
    case "Improving":
      return "info";
    default:
      return "neutral";
  }
}

export function ResumeOverviewWidget({ resumes }: ResumeOverviewWidgetProps) {
  const { notify } = useToast();

  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h3 className="font-display text-lg font-semibold text-foreground">Recent Resumes</h3>
          <p className="text-xs text-foreground-secondary">
            Unvalidated drafts stay strictly locked until external ATS checks reach &gt;= 80%.
          </p>
        </div>

        <Link
          href="/studio/resumes"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-secondary hover:underline"
        >
          Open Studio
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      <div className="mt-4 space-y-3">
        {resumes.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No resumes generated yet"
            description="Accept a matched opportunity when you are ready to generate and externally validate a tailored resume."
          />
        ) : (
          resumes.map((resume) => {
            const released = canExposeResumeContent(resume);
            return (
              <div key={resume.id} className="rounded-lg border border-border bg-secondary/70 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-sm font-semibold text-foreground">
                        {resume.title}
                      </p>
                      <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-foreground-muted">
                        {resume.version}
                      </span>
                    </div>
                    <p className="text-xs text-foreground-secondary">
                      {resume.targetRole} • {resume.targetCompany} • Updated {resume.updatedAt}
                    </p>
                  </div>

                  <Badge variant={getStatusVariant(resume.validationStatus)}>
                    {resume.validationStatus}
                  </Badge>
                </div>

                {released ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <span className="text-[11px] text-status-success">
                      {resume.externalAtsSummary}
                    </span>
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          notify({
                            tone: "info",
                            title: "Editor preview pending",
                            description:
                              "Full Validated Resume Editor connects in the Resume Studio milestone.",
                          })
                        }
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        Preview
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          notify({
                            tone: "info",
                            title: "Export pending backend",
                            description:
                              "PDF and DOCX export activates once real resume generation and external ATS validation are wired.",
                          })
                        }
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Export
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3 flex items-center justify-between gap-2 rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground-muted">
                    <span className="inline-flex items-center gap-2">
                      <Lock className="h-3.5 w-3.5 text-status-warning" aria-hidden="true" />
                      Locked — preview and download unavailable until external ATS validation passes
                      (&gt;= 80%).
                    </span>
                    <Link
                      href="/studio/ats-reports"
                      className="shrink-0 font-medium text-accent-secondary hover:underline"
                    >
                      Status
                    </Link>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}
