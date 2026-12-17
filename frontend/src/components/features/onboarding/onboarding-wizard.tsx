"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2, Info, Pencil } from "lucide-react";

import { MiniAssistantSymbol } from "@/components/brand/mini-assistant-symbol";
import { MiniLogo } from "@/components/brand/mini-logo";
import {
  StepDocumentUpload,
  StepEducation,
  StepExperience,
  StepJobPreferences,
  StepPersonalInfo,
  StepProjectsCerts,
  StepSkills,
} from "@/components/features/onboarding/onboarding-steps";
import {
  createInitialOnboardingState,
  ONBOARDING_STEPS,
  type OnboardingState,
} from "@/components/features/onboarding/types";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";

export function OnboardingWizard() {
  const [step, setStep] = React.useState(1);
  const [data, setData] = React.useState<OnboardingState>(() => createInitialOnboardingState());
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [completed, setCompleted] = React.useState(false);

  const currentMeta = ONBOARDING_STEPS[step - 1] ?? ONBOARDING_STEPS[0];
  const progressPercent = Math.round((step / ONBOARDING_STEPS.length) * 100);

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 1) {
      if (!data.personal.fullName.trim()) nextErrors.fullName = "Full name is required.";
      if (!data.personal.headline.trim()) nextErrors.headline = "Target headline is required.";
      if (!data.personal.location.trim()) nextErrors.location = "Location is required.";
    }

    if (targetStep === 2) {
      const hasValidEdu = data.education.some(
        (item) => item.institution.trim() && item.degree.trim()
      );
      if (!hasValidEdu) {
        nextErrors.education = "Provide at least one institution and degree.";
      }
    }

    if (targetStep === 3 && data.track === "experienced") {
      const hasValidExp = data.experience.some(
        (item) => item.roleTitle.trim() && item.company.trim()
      );
      if (!hasValidExp) {
        nextErrors.experience =
          "Add at least one role and company, or switch to the Fresher / Recent Graduate path.";
      }
    }

    if (targetStep === 4 && data.skills.length === 0) {
      nextErrors.skills = "Select or add at least one technical skill.";
    }

    if (targetStep === 6) {
      if (data.preferences.preferredRoles.length === 0) {
        nextErrors.preferredRoles = "Add at least one preferred job role.";
      }
      if (data.preferences.arrangements.length === 0) {
        nextErrors.arrangements = "Select at least one work arrangement.";
      }
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setCompleted(false);
    setStep((prev) => Math.min(ONBOARDING_STEPS.length, prev + 1));
  };

  const handleBack = () => {
    setErrors({});
    setCompleted(false);
    setStep((prev) => Math.max(1, prev - 1));
  };

  return (
    <div className="min-h-screen bg-canvas bg-hero-aura text-foreground">
      <header className="sticky top-0 z-sticky border-b border-border bg-topbar backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link href="/" className="rounded-sm">
              <MiniLogo />
            </Link>
            <Badge variant="accent" className="hidden sm:inline-flex">
              Candidate Onboarding
            </Badge>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeSwitcher />
            <Link
              href="/login"
              className="inline-flex h-9 items-center rounded-md border border-border px-3 text-xs font-medium text-foreground-secondary hover:bg-elevated hover:text-foreground"
            >
              Sign In
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <aside className="space-y-4 lg:col-span-4">
            <Card className="p-5">
              <div className="flex items-center gap-3 pb-4">
                <MiniAssistantSymbol state={completed ? "success" : "idle"} size="md" />
                <div>
                  <p className="font-mono text-xs text-accent-secondary">
                    Step {step} of {ONBOARDING_STEPS.length}
                  </p>
                  <p className="font-display text-sm font-semibold text-foreground">
                    {currentMeta.title}
                  </p>
                </div>
              </div>

              <ProgressBar value={progressPercent} label="Onboarding progress" />

              <ol className="mt-5 hidden space-y-1.5 lg:block" aria-label="Onboarding steps">
                {ONBOARDING_STEPS.map((item) => {
                  const isCurrent = item.number === step;
                  const isVisited = item.number < step;
                  return (
                    <li key={item.number}>
                      <button
                        type="button"
                        onClick={() => {
                          if (item.number <= step) {
                            setErrors({});
                            setStep(item.number);
                          }
                        }}
                        disabled={item.number > step}
                        className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-xs transition-colors ${
                          isCurrent
                            ? "bg-accent-soft font-semibold text-foreground"
                            : isVisited
                              ? "text-foreground-secondary hover:bg-elevated"
                              : "cursor-not-allowed text-foreground-muted"
                        }`}
                      >
                        <span>
                          0{item.number}. {item.title}
                        </span>
                        {isVisited && <CheckCircle2 className="h-3.5 w-3.5 text-status-success" />}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </Card>
          </aside>

          <section className="lg:col-span-8">
            <Card className="p-6 sm:p-8">
              <div className="mb-6 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <p className="font-mono text-xs uppercase tracking-wider text-accent-secondary">
                    Step 0{step}
                  </p>
                  <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
                    {currentMeta.title}
                  </h1>
                </div>
                <Badge variant="neutral">Temporary UI State</Badge>
              </div>

              {step === 1 && <StepPersonalInfo data={data} setData={setData} errors={errors} />}
              {step === 2 && <StepEducation data={data} setData={setData} errors={errors} />}
              {step === 3 && <StepExperience data={data} setData={setData} errors={errors} />}
              {step === 4 && <StepSkills data={data} setData={setData} errors={errors} />}
              {step === 5 && <StepProjectsCerts data={data} setData={setData} errors={errors} />}
              {step === 6 && <StepJobPreferences data={data} setData={setData} errors={errors} />}
              {step === 7 && <StepDocumentUpload data={data} setData={setData} errors={errors} />}

              {step === 8 && (
                <div className="space-y-4">
                  {completed && (
                    <div
                      role="status"
                      className="flex items-start gap-2.5 rounded-md border border-status-success/40 bg-status-success/10 p-4 text-xs leading-relaxed text-foreground"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-status-success"
                        aria-hidden="true"
                      />
                      <span>
                        Onboarding review confirmed in temporary session memory. Database
                        persistence and document ingestion will connect in the upcoming profile
                        &amp; memory milestone.
                      </span>
                    </div>
                  )}

                  <div className="flex items-start gap-2.5 rounded-md border border-active bg-accent-soft p-3 text-xs text-foreground">
                    <Info
                      className="mt-0.5 h-4 w-4 shrink-0 text-accent-secondary"
                      aria-hidden="true"
                    />
                    <span>
                      Review your entries carefully. No sensitive candidate data or files have been
                      persisted to external storage.
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {[
                      {
                        label: "Personal",
                        stepNum: 1,
                        summary: `${data.personal.fullName || "Not provided"} • ${
                          data.personal.headline || "No headline"
                        }`,
                      },
                      {
                        label: "Education",
                        stepNum: 2,
                        summary: `${data.education.filter((e) => e.institution).length} entry(ies)`,
                      },
                      {
                        label: "Experience",
                        stepNum: 3,
                        summary:
                          data.track === "fresher"
                            ? "Fresher / Recent Graduate path"
                            : `${data.experience.filter((e) => e.roleTitle).length} role(s)`,
                      },
                      {
                        label: "Technical Skills",
                        stepNum: 4,
                        summary: data.skills.length ? data.skills.join(", ") : "None selected",
                      },
                      {
                        label: "Projects & Certs",
                        stepNum: 5,
                        summary: `${data.projects.filter((p) => p.name).length} project(s), ${
                          data.certifications.filter((c) => c.name).length
                        } cert(s)`,
                      },
                      {
                        label: "Job Preferences",
                        stepNum: 6,
                        summary: `${
                          data.preferences.preferredRoles.join(", ") || "No roles"
                        } (${data.preferences.arrangements.join(", ") || "Any"})`,
                      },
                      {
                        label: "Staged Documents",
                        stepNum: 7,
                        summary: `${data.stagedDocuments.length} staged file(s)`,
                      },
                    ].map((block) => (
                      <Card key={block.label} className="bg-secondary p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-foreground">
                            {block.label}
                          </span>
                          <button
                            type="button"
                            onClick={() => setStep(block.stepNum)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-accent-secondary hover:underline"
                          >
                            <Pencil className="h-3 w-3" aria-hidden="true" />
                            Edit
                          </button>
                        </div>
                        <p className="mt-1.5 text-xs text-foreground-secondary">{block.summary}</p>
                      </Card>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
                <Button type="button" variant="outline" onClick={handleBack} disabled={step === 1}>
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Previous
                </Button>

                <div className="flex items-center gap-2.5">
                  {step === 5 || step === 7 ? (
                    <Button
                      type="button"
                      variant="ghost"
                      onClick={() => setStep((prev) => prev + 1)}
                    >
                      Skip optional step
                    </Button>
                  ) : null}

                  {step < ONBOARDING_STEPS.length ? (
                    <Button type="button" onClick={handleNext}>
                      Next
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  ) : (
                    <Button type="button" onClick={() => setCompleted(true)}>
                      <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                      Confirm Review
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          </section>
        </div>
      </main>
    </div>
  );
}
