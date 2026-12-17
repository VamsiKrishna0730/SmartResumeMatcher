"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  Briefcase,
  FileEdit,
  FolderOpen,
  Sparkles,
  Wand2,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { CandidateProfileSummary } from "@/lib/dashboard/types";

interface WelcomeHeroProps {
  candidate: CandidateProfileSummary;
  isNewCandidate?: boolean;
  isIllustrativePreview?: boolean;
  matchedCount?: number;
  savedCount?: number;
  appliedCount?: number;
}

function getLocalGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

export function WelcomeHero({
  candidate,
  isNewCandidate = false,
  isIllustrativePreview = false,
  matchedCount = 7,
  savedCount = 3,
  appliedCount = 3,
}: WelcomeHeroProps) {
  const [greeting, setGreeting] = React.useState("Welcome back");

  React.useEffect(() => {
    setGreeting(getLocalGreeting());
  }, []);

  const primaryHref = isNewCandidate || candidate.profileCompletion < 60 ? "/onboarding" : "/jobs";
  const primaryLabel =
    isNewCandidate || candidate.profileCompletion < 60 ? "Complete Profile" : "Discover Jobs";

  const secondaryHref = isNewCandidate || candidate.profileCompletion < 60 ? "/jobs" : "/matches";
  const secondaryLabel =
    isNewCandidate || candidate.profileCompletion < 60 ? "Discover Jobs" : "View Matches";

  const toReviewCount = Math.max(0, matchedCount - savedCount);
  const totalRing = Math.max(1, savedCount + appliedCount + toReviewCount);
  const savedPct = Math.round((savedCount / totalRing) * 100);
  const appliedPct = Math.round((appliedCount / totalRing) * 100);

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="mini-feature-banner flex flex-col justify-between rounded-[18px] p-6 sm:p-7 lg:col-span-7">
          <div className="relative z-10 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-white">
                <Sparkles className="h-3 w-3 text-sky-300" aria-hidden="true" />
                {candidate.headline}
              </span>
              {isIllustrativePreview && (
                <span className="rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] text-sky-100">
                  Illustrative Preview
                </span>
              )}
            </div>

            <h2 className="font-display text-2xl font-bold tracking-tight text-white sm:text-3xl">
              {greeting}, {candidate.firstName}.
            </h2>

            <p className="max-w-xl text-sm leading-relaxed text-sky-100/90">
              Your next opportunity starts here.{" "}
              <span className="text-sky-100/75">{candidate.careerSummary}</span>
            </p>
          </div>

          <div className="relative z-10 mt-5 flex flex-wrap items-center gap-3">
            <Link
              href={primaryHref}
              className="inline-flex h-10 items-center gap-2 rounded-md bg-accent-primary px-4 text-sm font-medium text-white shadow-glow transition-opacity hover:opacity-95"
            >
              {primaryLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href={secondaryHref}
              className="inline-flex h-10 items-center rounded-md border border-white/25 bg-white/10 px-4 text-sm font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/20"
            >
              {secondaryLabel}
            </Link>
          </div>
        </div>

        <Card className="flex flex-col justify-between p-6 lg:col-span-5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-foreground">
                Opportunity Overview
              </h3>
              <p className="text-xs text-foreground-muted">
                Pipeline snapshot across matched, saved, and tracked roles
              </p>
            </div>
            <Badge variant="neutral" className="font-mono text-[10px]">
              Snapshot
            </Badge>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-5">
            <div
              role="img"
              aria-label={`Opportunity breakdown: ${savedCount} saved, ${appliedCount} applied, ${toReviewCount} to review`}
              className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full"
              style={{
                background: `conic-gradient(var(--accent-secondary) 0% ${savedPct}%, var(--status-success) ${savedPct}% ${savedPct + appliedPct}%, var(--accent-cyan) ${savedPct + appliedPct}% 100%)`,
              }}
            >
              <div className="flex h-[86px] w-[86px] flex-col items-center justify-center rounded-full bg-card text-center">
                <span className="font-display text-2xl font-bold tabular-nums text-foreground">
                  {matchedCount}
                </span>
                <span className="text-[10px] text-foreground-muted">Matched</span>
              </div>
            </div>

            <ul className="min-w-[140px] flex-1 space-y-2 text-xs">
              <li className="flex items-center justify-between border-b border-border pb-1.5">
                <span className="flex items-center gap-2 text-foreground-secondary">
                  <span className="h-2 w-2 rounded-full bg-accent-secondary" aria-hidden="true" />
                  Saved
                </span>
                <strong className="font-mono tabular-nums text-foreground">{savedCount}</strong>
              </li>
              <li className="flex items-center justify-between border-b border-border pb-1.5">
                <span className="flex items-center gap-2 text-foreground-secondary">
                  <span className="h-2 w-2 rounded-full bg-status-success" aria-hidden="true" />
                  Applied
                </span>
                <strong className="font-mono tabular-nums text-foreground">{appliedCount}</strong>
              </li>
              <li className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-foreground-secondary">
                  <span className="h-2 w-2 rounded-full bg-accent-cyan" aria-hidden="true" />
                  To Review
                </span>
                <strong className="font-mono tabular-nums text-foreground">{toReviewCount}</strong>
              </li>
            </ul>
          </div>
        </Card>
      </div>

      {/* Quick Actions Strip */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-foreground-muted">
          Quick Actions:
        </span>
        {[
          { label: "Discover Jobs", href: "/jobs", icon: Briefcase },
          { label: "Generate Resume", href: "/studio/builder", icon: FileEdit },
          { label: "Analyze Resume", href: "/studio/analyzer", icon: BarChart3 },
          { label: "Open Apply Agent", href: "/apply-agent", icon: Wand2 },
          { label: "Manage Documents", href: "/documents", icon: FolderOpen },
        ].map((qa) => {
          const Icon = qa.icon;
          return (
            <Link
              key={qa.href}
              href={qa.href}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground-secondary transition-colors hover:border-active hover:text-foreground"
            >
              <Icon className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
              {qa.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
