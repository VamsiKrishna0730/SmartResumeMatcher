"use client";

import Link from "next/link";
import { ArrowUpRight, Briefcase, FileCheck2, FolderKanban, UserCheck } from "lucide-react";

import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import type { DashboardMetrics } from "@/lib/dashboard/types";

interface KeyMetricsGridProps {
  metrics: DashboardMetrics;
}

export function KeyMetricsGrid({ metrics }: KeyMetricsGridProps) {
  const cards = [
    {
      title: "Profile Completion",
      value: `${metrics.profileCompletion}%`,
      subtitle: metrics.profileCompletionDetail,
      href: metrics.profileCompletion < 100 ? "/onboarding" : "/profile",
      actionLabel: metrics.profileCompletion < 100 ? "Complete Profile" : "View Profile",
      icon: UserCheck,
      ringValue: metrics.profileCompletion,
      ringTone: "accent" as const,
    },
    {
      title: "Matched Opportunities",
      value: metrics.matchedOpportunities,
      subtitle: metrics.matchedOpportunitiesDetail,
      href: "/matches",
      actionLabel: "View Matches",
      icon: Briefcase,
      ringValue: null,
      ringTone: "cyan" as const,
    },
    {
      title: "Validated Resumes",
      value: metrics.validatedResumes,
      subtitle: metrics.validatedResumesDetail,
      href: "/studio/resumes",
      actionLabel: "Open Studio",
      icon: FileCheck2,
      ringValue: null,
      ringTone: "success" as const,
    },
    {
      title: "Active Applications",
      value: metrics.activeApplications,
      subtitle: metrics.activeApplicationsDetail,
      href: "/applications",
      actionLabel: "Track Pipeline",
      icon: FolderKanban,
      ringValue: null,
      ringTone: "cyan" as const,
    },
  ];

  return (
    <section
      aria-label="Key career metrics"
      className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
    >
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <Card
            key={card.title}
            className="flex flex-col justify-between p-5 transition-all duration-fast hover:border-active"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-foreground-muted">{card.title}</p>
                <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-foreground">
                  {card.value}
                </p>
              </div>
              {card.ringValue !== null ? (
                <ProgressRing
                  value={card.ringValue}
                  size={46}
                  strokeWidth={4}
                  tone={card.ringTone}
                  label={card.title}
                />
              ) : (
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
              )}
            </div>

            <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
              <p className="truncate text-xs text-foreground-secondary">{card.subtitle}</p>
              <Link
                href={card.href}
                className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-accent-secondary hover:underline"
              >
                {card.actionLabel}
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </div>
          </Card>
        );
      })}
    </section>
  );
}
