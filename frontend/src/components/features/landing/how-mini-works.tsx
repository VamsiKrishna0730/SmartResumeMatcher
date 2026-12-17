"use client";

import * as React from "react";
import {
  CheckCircle2,
  Database,
  Download,
  FileEdit,
  Search,
  ShieldCheck,
  UserPlus,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

const JOURNEY_STEPS = [
  {
    number: "01",
    title: "Create your profile",
    detail:
      "Add your education, experience, projects, and work preferences through a structured onboarding flow.",
    gate: "Candidate input",
    icon: UserPlus,
  },
  {
    number: "02",
    title: "Build career memory",
    detail:
      "Upload resumes or certificates, review extracted records, and confirm what MINI indexes into persistent memory.",
    gate: "Explicit confirmation required",
    icon: Database,
  },
  {
    number: "03",
    title: "Discover matching opportunities",
    detail:
      "Review opportunities from configured sources ranked transparently against your verified skills and goals.",
    gate: "Explainable scoring",
    icon: Search,
  },
  {
    number: "04",
    title: "Accept a job opportunity",
    detail:
      "Save, reject, or accept an opportunity. Resume generation never runs automatically without your approval.",
    gate: "Approval gate",
    icon: CheckCircle2,
  },
  {
    number: "05",
    title: "Generate a personalized resume",
    detail:
      "MINI selects only relevant verified experience and projects aligned to the target role without fabricating facts.",
    gate: "Factual consistency check",
    icon: FileEdit,
  },
  {
    number: "06",
    title: "Validate through external ATS services",
    detail:
      "With your consent, the draft is checked by configured external ATS providers and must meet the 80% threshold.",
    gate: "Fail-closed >= 80% policy",
    icon: ShieldCheck,
  },
  {
    number: "07",
    title: "Review and download",
    detail:
      "Once validated, unlock the editor to inspect versions, refine content, and export PDF or DOCX files.",
    gate: "Version-tracked release",
    icon: Download,
  },
] as const;

export function HowMiniWorks() {
  const [selectedIndex, setSelectedIndex] = React.useState(0);
  const activeStep = JOURNEY_STEPS[selectedIndex] ?? JOURNEY_STEPS[0];
  const ActiveIcon = activeStep.icon;

  return (
    <section id="how-it-works" className="border-t border-border px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-accent-secondary">
            Candidate Journey
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            How MINI Works
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary sm:text-base">
            Every step combines intelligent automation with explicit candidate approval and external
            validation safeguards.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div
            role="tablist"
            aria-label="Candidate journey steps"
            className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:col-span-7 lg:grid-cols-1"
          >
            {JOURNEY_STEPS.map((step, index) => {
              const Icon = step.icon;
              const isActive = index === selectedIndex;
              return (
                <button
                  key={step.number}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setSelectedIndex(index)}
                  className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left transition-all duration-fast ${
                    isActive
                      ? "border-active bg-elevated shadow-card"
                      : "border-border bg-card hover:border-active/60"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold text-accent-secondary">
                      {step.number}
                    </span>
                    <span className="text-sm font-medium text-foreground">{step.title}</span>
                  </div>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? "text-accent-cyan" : "text-foreground-muted"
                    }`}
                    aria-hidden="true"
                  />
                </button>
              );
            })}
          </div>

          <Card className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent-soft text-accent-secondary">
                  <ActiveIcon className="h-5 w-5" aria-hidden="true" />
                </div>
                <Badge variant="accent">{activeStep.gate}</Badge>
              </div>
              <p className="font-mono text-xs text-foreground-muted">
                Step {activeStep.number} of 07
              </p>
              <h3 className="font-display text-2xl font-bold text-foreground">
                {activeStep.title}
              </h3>
              <p className="text-sm leading-relaxed text-foreground-secondary sm:text-base">
                {activeStep.detail}
              </p>
            </div>

            <div className="mt-8 flex items-center gap-1.5 pt-4">
              {JOURNEY_STEPS.map((step, idx) => (
                <button
                  key={step.number}
                  type="button"
                  aria-label={`Jump to step ${step.number}: ${step.title}`}
                  onClick={() => setSelectedIndex(idx)}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    idx <= selectedIndex ? "bg-accent-primary" : "bg-elevated"
                  }`}
                />
              ))}
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
