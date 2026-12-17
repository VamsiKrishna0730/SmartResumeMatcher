"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { PENDING_MODULE_METADATA } from "@/components/workspace/navigation-config";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { DashboardData } from "@/lib/dashboard/types";

interface PendingFeatureWorkspaceProps {
  routePath: string;
  initialData: DashboardData;
}

export function PendingFeatureWorkspace({ routePath, initialData }: PendingFeatureWorkspaceProps) {
  const meta = PENDING_MODULE_METADATA[routePath] ?? {
    title: "MINI Module",
    group: "Workspace",
    description: "This dedicated workspace view is scheduled for its feature milestone.",
    plannedCapabilities: [],
  };

  return (
    <WorkspaceShell
      pageTitle={meta.title}
      breadcrumbGroup={meta.group}
      candidate={initialData.candidate}
      jobs={initialData.jobs}
      resumes={initialData.resumes}
      notifications={initialData.notifications}
      isDevPreview={initialData.isIllustrativePreview}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="space-y-5 p-6 sm:p-8 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Badge variant="warning">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              Feature Integration Pending
            </Badge>
            <span className="font-mono text-xs text-foreground-muted">{routePath}</span>
          </div>

          <div className="space-y-2">
            <h2 className="font-display text-2xl font-bold text-foreground">{meta.title}</h2>
            <p className="text-sm leading-relaxed text-foreground-secondary">{meta.description}</p>
          </div>

          {meta.plannedCapabilities.length > 0 && (
            <div className="space-y-2.5 rounded-lg border border-border bg-secondary p-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-foreground-muted">
                Planned Capabilities
              </p>
              <ul className="space-y-2 text-xs text-foreground-secondary">
                {meta.plannedCapabilities.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-cyan" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/dashboard"
              className="inline-flex h-10 items-center gap-2 rounded-md bg-accent-primary px-4 text-sm font-medium text-accent-foreground shadow-glow"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Back to Dashboard
            </Link>
            <Link
              href="/onboarding"
              className="inline-flex h-10 items-center rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-elevated"
            >
              Open Candidate Onboarding
            </Link>
          </div>
        </Card>
      </div>
    </WorkspaceShell>
  );
}
