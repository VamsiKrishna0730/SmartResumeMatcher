import {
  CheckCircle2,
  Database,
  FileCheck2,
  GitBranch,
  Kanban,
  Layers,
  Radar,
  ShieldAlert,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

export function FeatureShowcase() {
  return (
    <section id="features" className="border-t border-border px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-accent-secondary">
            Platform Architecture
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Purpose-Built Modules, Zero Guesswork
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary sm:text-base">
            Each capability is designed around factual provenance, transparent scoring, and strict
            validation boundaries.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* 1. Persistent Career Memory — Wide spotlight */}
          <Card className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-col justify-between gap-6 md:flex-row">
              <div className="max-w-md space-y-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
                  <Database className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-semibold text-foreground">
                  Persistent Career Memory
                </h3>
                <p className="text-sm leading-relaxed text-foreground-secondary">
                  Every skill, role, project, and credential is indexed per candidate with document
                  provenance. Extracted records require your confirmation before entering active
                  memory.
                </p>
              </div>
              <div className="w-full space-y-2 rounded-lg border border-border bg-secondary p-4 md:max-w-[260px]">
                <p className="font-mono text-[11px] text-foreground-muted">
                  PROVENANCE LEDGER (ILLUSTRATIVE)
                </p>
                <div className="rounded border border-border bg-card p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">Distributed API Lead</span>
                    <Badge variant="success">Verified</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-foreground-muted">Source: Resume_2025.pdf</p>
                </div>
                <div className="rounded border border-status-warning/35 bg-card p-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-foreground">Cloud Architecture Cert</span>
                    <Badge variant="warning">Review</Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-foreground-muted">Awaiting confirmation</p>
                </div>
              </div>
            </div>
          </Card>

          {/* 2. Intelligent Job Discovery — Compact source panel */}
          <Card className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div className="space-y-3">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent-cyan">
                <Radar className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground">
                Intelligent Job Discovery
              </h3>
              <p className="text-sm leading-relaxed text-foreground-secondary">
                Aggregate listings from authorized Telegram channels, LinkedIn posts, WhatsApp
                feeds, and configured sources with automatic duplicate and expiry detection.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap gap-2 rounded-lg border border-border bg-secondary p-3.5">
              <Badge variant="info">Telegram</Badge>
              <Badge variant="accent">LinkedIn</Badge>
              <Badge variant="success">WhatsApp</Badge>
              <Badge variant="neutral">Deduplicated</Badge>
            </div>
          </Card>

          {/* 3. Explainable Job Matching */}
          <Card className="p-6 sm:p-8 lg:col-span-5">
            <div className="space-y-4">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
                <Layers className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground">
                Explainable Job Matching
              </h3>
              <p className="text-sm leading-relaxed text-foreground-secondary">
                Inspect why an opportunity matches across technical skills, projects, experience,
                and location preferences—clearly separated from external ATS scores.
              </p>
              <div className="space-y-2 rounded-lg border border-border bg-secondary p-3.5 text-xs">
                <div className="flex justify-between text-foreground-secondary">
                  <span>Skill Overlap</span>
                  <span className="font-mono text-foreground">Highlighted</span>
                </div>
                <div className="flex justify-between text-foreground-secondary">
                  <span>Missing Qualifications</span>
                  <span className="font-mono text-status-warning">Flagged Honestly</span>
                </div>
              </div>
            </div>
          </Card>

          {/* 4. Personalized Resume Generation */}
          <Card className="p-6 sm:p-8 lg:col-span-7">
            <div className="flex flex-col justify-between gap-6 md:flex-row">
              <div className="max-w-md space-y-3">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
                  <GitBranch className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 className="font-display text-xl font-semibold text-foreground">
                  Personalized Resume Generation
                </h3>
                <p className="text-sm leading-relaxed text-foreground-secondary">
                  Tailored for fresher, experienced, and role-specific resumes. MINI retrieves
                  verified career facts, drafts targeted versions, and preserves version history
                  without ever inventing employers, skills, or metrics.
                </p>
              </div>
              <div className="w-full space-y-2 rounded-lg border border-border bg-secondary p-4 md:max-w-[260px]">
                <p className="font-mono text-[11px] text-foreground-muted">FACTUAL GUARDRAIL</p>
                <div className="flex items-start gap-2 text-xs text-foreground-secondary">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-success" />
                  <span>Claims cross-checked against Career Memory</span>
                </div>
                <div className="flex items-start gap-2 text-xs text-foreground-secondary">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-cyan" />
                  <span>Begins only after explicit opportunity acceptance</span>
                </div>
              </div>
            </div>
          </Card>

          {/* 5. External ATS Validation */}
          <Card className="p-6 sm:p-8 lg:col-span-6">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-status-success">
                  <FileCheck2 className="h-5 w-5" aria-hidden="true" />
                </div>
                <Badge variant="warning">Strict 80% Gate</Badge>
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground">
                External ATS Validation
              </h3>
              <p className="text-sm leading-relaxed text-foreground-secondary">
                With your consent, resumes are checked against configured external ATS websites.
                Drafts stay inaccessible across UI, APIs, and downloads until every required website
                meets the minimum 80% threshold.
              </p>
            </div>
          </Card>

          {/* 6. Application Tracking */}
          <Card className="p-6 sm:p-8 lg:col-span-6">
            <div className="space-y-4">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-md bg-accent-soft text-accent-cyan">
                <Kanban className="h-5 w-5" aria-hidden="true" />
              </div>
              <h3 className="font-display text-xl font-semibold text-foreground">
                Application Tracking
              </h3>
              <p className="text-sm leading-relaxed text-foreground-secondary">
                Organize saved roles, validated resume versions, submission dates, notes, and
                follow-up reminders across Kanban and table views.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {["Saved", "Resume Ready", "Applied", "Shortlisted", "Offered"].map((stage) => (
                  <Badge key={stage} variant="neutral">
                    {stage}
                  </Badge>
                ))}
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
