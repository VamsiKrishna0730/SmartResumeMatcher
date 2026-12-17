"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  Lock,
  Sparkles,
  Upload,
} from "lucide-react";

import { MiniLogo } from "@/components/brand/mini-logo";
import { useApplyAgentSession } from "@/components/features/apply-agent/apply-agent-session-context";
import { ApplyAgentSidePanel } from "@/components/features/apply-agent/apply-agent-side-panel";
import { useStudioSession } from "@/components/features/studio/studio-session-context";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { APPLY_SCENARIO_LABELS } from "@/lib/apply-agent/constants";
import type { ApplyAgentScenarioId, ApplyAgentWorkspaceBundle } from "@/lib/apply-agent/types";
import { canReleaseResumeRecord } from "@/lib/studio/release-eligibility";
import type {
  StudioResumeRecord,
  StudioScenarioId,
  StudioWorkspaceBundle,
} from "@/lib/studio/types";

interface ApplyAgentDemoViewProps {
  initialScenarios: Record<ApplyAgentScenarioId, ApplyAgentWorkspaceBundle>;
  initialStudioScenarios: Record<StudioScenarioId, StudioWorkspaceBundle>;
  extraEligibleResume?: StudioResumeRecord | null;
}

interface DemoFormState {
  firstName: string;
  lastName: string;
  fullName: string;
  email: string;
  phone: string;
  linkedinUrl: string;
  location: string;
  schoolSearch: string;
  universitySelect: string;
  customUniversity: string;
  degreeSelect: string;
  satActScore: string;
  previousCompany: string;
  previousTitle: string;
  workAuthRadio: "" | "Yes" | "No" | "Require sponsorship";
  confirmAccuracyCheck: boolean;
  customQuestionText: string;
  attachedResumeLabel: string | null;
}

const EMPTY_DEMO_FORM: DemoFormState = {
  firstName: "",
  lastName: "",
  fullName: "",
  email: "",
  phone: "",
  linkedinUrl: "",
  location: "",
  schoolSearch: "",
  universitySelect: "",
  customUniversity: "",
  degreeSelect: "",
  satActScore: "",
  previousCompany: "",
  previousTitle: "",
  workAuthRadio: "",
  confirmAccuracyCheck: false,
  customQuestionText: "",
  attachedResumeLabel: null,
};

export function ApplyAgentDemoView({
  initialScenarios,
  initialStudioScenarios,
  extraEligibleResume = null,
}: ApplyAgentDemoViewProps) {
  const { notify } = useToast();
  const applySession = useApplyAgentSession(initialScenarios);
  const studioSession = useStudioSession(initialStudioScenarios);

  const [step, setStep] = React.useState(1);
  const [formOpened, setFormOpened] = React.useState(true);
  const [formState, setFormState] = React.useState<DemoFormState>(EMPTY_DEMO_FORM);

  const activeBundle = applySession.bundle ?? initialScenarios["complete-profile"];
  const activeStudio = studioSession.bundle ?? initialStudioScenarios.active;

  const availableResumes = React.useMemo(() => {
    if (activeBundle.scenario === "multiple-eligible-resumes" && extraEligibleResume) {
      return [...activeStudio.resumes, extraEligibleResume];
    }
    return activeStudio.resumes;
  }, [activeStudio.resumes, activeBundle.scenario, extraEligibleResume]);

  const selectedResume =
    availableResumes.find((r) => r.id === activeBundle.selectedResumeId) ?? null;
  const selectedIsEligible = selectedResume ? canReleaseResumeRecord(selectedResume) : false;

  const filteredUniversities = React.useMemo(() => {
    const opts = activeBundle.detectedJob.universityDropdownOptions;
    const q = formState.schoolSearch.trim().toLowerCase();
    if (!q) return opts;
    const matches = opts.filter((o) => o.toLowerCase().includes(q));
    return matches.includes("Other") || !opts.includes("Other") ? matches : [...matches, "Other"];
  }, [activeBundle.detectedJob.universityDropdownOptions, formState.schoolSearch]);

  const handleScenarioSwitch = (nextScenario: ApplyAgentScenarioId) => {
    applySession.switchScenario(nextScenario);
    setFormState(EMPTY_DEMO_FORM);
    setStep(1);
  };

  const applyVerifiedFieldsToDemoForm = () => {
    const val = (key: string) => activeBundle.fields.find((f) => f.fieldKey === key)?.value ?? "";

    const attached =
      selectedResume && selectedIsEligible
        ? `${selectedResume.title} (${selectedResume.currentVersion})`
        : null;

    setFormState((prev) => ({
      ...prev,
      firstName: val("firstName"),
      lastName: val("lastName"),
      fullName: val("fullName"),
      email: val("email"),
      phone: val("phone"),
      linkedinUrl: val("linkedinUrl"),
      location: val("location"),
      universitySelect: val("schoolDropdown"),
      customUniversity: val("schoolDropdown") === "Other" ? val("schoolCustomName") : "",
      degreeSelect: val("degree"),
      satActScore: val("testScoreSatAct"), // Strictly remains "" when unavailable!
      previousCompany: val("previousCompany"),
      previousTitle: val("previousTitle"),
      workAuthRadio: "",
      attachedResumeLabel: attached,
    }));

    applySession.triggerAutofill();
    notify({
      tone: selectedIsEligible ? "success" : "error",
      title: selectedIsEligible
        ? "Demo form populated from verified Career Memory"
        : "Form populated — resume attachment blocked",
      description: selectedIsEligible
        ? "Review university fallback, missing scores, and work authorization before submitting."
        : "Selected resume is locked (< 80% external ATS). Switch to an eligible resume in the side panel.",
    });
  };

  return (
    <div className="min-h-screen bg-canvas text-foreground">
      <header className="sticky top-0 z-sticky border-b border-border bg-topbar backdrop-blur-md">
        <div className="mx-auto flex min-h-16 max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-2 sm:flex-nowrap sm:gap-4 sm:px-6 sm:py-0">
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <Link href="/apply-agent" className="inline-flex items-center gap-2">
              <MiniLogo />
            </Link>
            <Badge variant="accent" className="hidden sm:inline-flex">
              Dev Demonstration Only
            </Badge>
          </div>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <ThemeSwitcher compactLabel />
            <Link
              href="/apply-agent"
              className="inline-flex h-9 items-center gap-1.5 whitespace-nowrap rounded-md border border-border bg-card px-2.5 text-xs font-medium text-foreground hover:border-active sm:px-3"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to Workspace
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-xs">
          <div>
            <p className="font-semibold text-foreground">
              Interactive Local Application Form Demonstration (No Live External Automation)
            </p>
            <p className="text-foreground-secondary">
              Test scenarios from both Apply Agent workflows — switch scenario below and click
              Autofill This Form in the side panel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="demo-scenario" className="text-foreground-muted">
              Demo Scenario:
            </label>
            <select
              id="demo-scenario"
              value={activeBundle.scenario}
              onChange={(e) => handleScenarioSwitch(e.target.value as ApplyAgentScenarioId)}
              className="h-9 max-w-full rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
            >
              {(Object.keys(APPLY_SCENARIO_LABELS) as ApplyAgentScenarioId[]).map((key) => (
                <option key={key} value={key}>
                  {APPLY_SCENARIO_LABELS[key]}
                </option>
              ))}
            </select>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setFormState(EMPTY_DEMO_FORM)}
            >
              Reset Form
            </Button>
          </div>
        </div>

        <div className="flex flex-col items-start gap-6 xl:flex-row">
          {/* LEFT MOCK CAREERS APPLICATION FORM */}
          <Card className="w-full min-w-0 flex-1 overflow-hidden border-border">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary px-5 py-3 text-xs">
              <div>
                <span className="font-mono text-[10px] uppercase text-accent-secondary">
                  {activeBundle.detectedJob.websiteDomain}
                </span>
                <h1 className="font-display text-lg font-bold text-foreground">
                  {activeBundle.detectedJob.jobTitle} — {activeBundle.detectedJob.companyName}
                </h1>
              </div>
              {!formOpened && (
                <Button type="button" size="sm" onClick={() => setFormOpened(true)}>
                  Open Application Form
                </Button>
              )}
            </div>

            {!formOpened ? (
              <div className="p-8 text-center text-xs">
                <p className="text-foreground-secondary">
                  Job description view active. Click Open Application Form (above or in Apply Agent)
                  to begin filling fields.
                </p>
              </div>
            ) : (
              <div className="space-y-5 p-6 text-xs">
                {/* Multi-step tabs */}
                <div className="flex flex-wrap gap-2 border-b border-border pb-3">
                  {[
                    { id: 1, label: "1. Personal & Contact" },
                    { id: 2, label: "2. Education & Scores" },
                    { id: 3, label: "3. Experience & Resume" },
                    { id: 4, label: "4. Questions & Review" },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setStep(s.id)}
                      className={`rounded-md border px-3 py-1.5 font-medium transition-colors ${
                        step === s.id
                          ? "border-active bg-accent-soft text-accent-secondary"
                          : "border-border bg-secondary text-foreground-secondary hover:text-foreground"
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>

                {step === 1 && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="demo-first" className="block font-medium text-foreground">
                        First Name *
                      </label>
                      <input
                        id="demo-first"
                        type="text"
                        value={formState.firstName}
                        onChange={(e) => setFormState((p) => ({ ...p, firstName: e.target.value }))}
                        placeholder="First name"
                        className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="demo-last" className="block font-medium text-foreground">
                        Last Name *
                      </label>
                      <input
                        id="demo-last"
                        type="text"
                        value={formState.lastName}
                        onChange={(e) => setFormState((p) => ({ ...p, lastName: e.target.value }))}
                        placeholder="Last name"
                        className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>
                    <div className="space-y-1.5 sm:col-span-2">
                      <label htmlFor="demo-full" className="block font-medium text-foreground">
                        Full Name *
                      </label>
                      <input
                        id="demo-full"
                        type="text"
                        value={formState.fullName}
                        onChange={(e) => setFormState((p) => ({ ...p, fullName: e.target.value }))}
                        placeholder="Full legal name"
                        className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="demo-email" className="block font-medium text-foreground">
                        Email Address *
                      </label>
                      <input
                        id="demo-email"
                        type="email"
                        value={formState.email}
                        onChange={(e) => setFormState((p) => ({ ...p, email: e.target.value }))}
                        placeholder="candidate@example.com"
                        className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="demo-phone" className="block font-medium text-foreground">
                        Phone Number *
                      </label>
                      <input
                        id="demo-phone"
                        type="tel"
                        value={formState.phone}
                        onChange={(e) => setFormState((p) => ({ ...p, phone: e.target.value }))}
                        placeholder="+91 ..."
                        className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="demo-location" className="block font-medium text-foreground">
                        Current Location *
                      </label>
                      <input
                        id="demo-location"
                        type="text"
                        value={formState.location}
                        onChange={(e) => setFormState((p) => ({ ...p, location: e.target.value }))}
                        placeholder="City, Country"
                        className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="demo-linkedin" className="block font-medium text-foreground">
                        LinkedIn URL
                      </label>
                      <input
                        id="demo-linkedin"
                        type="url"
                        value={formState.linkedinUrl}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, linkedinUrl: e.target.value }))
                        }
                        placeholder="https://linkedin.com/in/..."
                        className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="demo-school-search"
                        className="block font-medium text-foreground"
                      >
                        Search University List
                      </label>
                      <input
                        id="demo-school-search"
                        type="text"
                        value={formState.schoolSearch}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, schoolSearch: e.target.value }))
                        }
                        placeholder="Filter university options..."
                        className="h-9 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label htmlFor="demo-uni" className="block font-medium text-foreground">
                          University / School *
                        </label>
                        <select
                          id="demo-uni"
                          value={formState.universitySelect}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, universitySelect: e.target.value }))
                          }
                          className="h-10 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                        >
                          <option value="">Select school...</option>
                          {filteredUniversities.map((u) => (
                            <option key={u} value={u}>
                              {u}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-1.5">
                        <label htmlFor="demo-degree" className="block font-medium text-foreground">
                          Degree *
                        </label>
                        <select
                          id="demo-degree"
                          value={formState.degreeSelect}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, degreeSelect: e.target.value }))
                          }
                          className="h-10 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                        >
                          <option value="">Select degree...</option>
                          <option value="Associate's Degree">Associate&apos;s Degree</option>
                          <option value="Bachelor's Degree (B.Tech CSE)">
                            Bachelor&apos;s Degree (B.Tech CSE)
                          </option>
                          <option value="Master's Degree">Master&apos;s Degree</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>

                    {formState.universitySelect === "Other" && (
                      <div className="space-y-1.5 rounded-lg border border-status-warning/40 bg-status-warning/10 p-3">
                        <label
                          htmlFor="demo-uni-custom"
                          className="block font-semibold text-foreground"
                        >
                          University Name (Verified Fallback when not in portal list) *
                        </label>
                        <input
                          id="demo-uni-custom"
                          type="text"
                          value={formState.customUniversity}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, customUniversity: e.target.value }))
                          }
                          placeholder="Enter verified institution name..."
                          className="h-9 w-full rounded-md border border-border bg-card px-3 text-foreground"
                        />
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label htmlFor="demo-sat" className="block font-medium text-foreground">
                        SAT / ACT Standardized Score (Optional — left empty when unknown)
                      </label>
                      <input
                        id="demo-sat"
                        type="text"
                        value={formState.satActScore}
                        onChange={(e) =>
                          setFormState((p) => ({ ...p, satActScore: e.target.value }))
                        }
                        placeholder="Leave blank if unavailable in Career Memory"
                        className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                      />
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label htmlFor="demo-company" className="block font-medium text-foreground">
                          Previous / Current Company *
                        </label>
                        <input
                          id="demo-company"
                          type="text"
                          value={formState.previousCompany}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, previousCompany: e.target.value }))
                          }
                          className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <label htmlFor="demo-title" className="block font-medium text-foreground">
                          Previous / Current Job Title *
                        </label>
                        <input
                          id="demo-title"
                          type="text"
                          value={formState.previousTitle}
                          onChange={(e) =>
                            setFormState((p) => ({ ...p, previousTitle: e.target.value }))
                          }
                          className="h-10 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
                        />
                      </div>
                    </div>

                    <div className="rounded-xl border border-dashed border-border bg-secondary/75 p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Upload className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                          <span className="font-semibold text-foreground">Resume Attachment *</span>
                        </div>
                        {formState.attachedResumeLabel && selectedIsEligible ? (
                          <Badge variant="success">
                            <FileCheck2 className="mr-1 h-3 w-3" aria-hidden="true" />
                            {formState.attachedResumeLabel}
                          </Badge>
                        ) : !selectedIsEligible ? (
                          <Badge variant="error">
                            <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                            Locked Draft Blocked (&lt; 80% ATS)
                          </Badge>
                        ) : (
                          <Badge variant="neutral">No resume attached yet</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-4">
                    <fieldset className="space-y-2 rounded-lg border border-border bg-secondary/70 p-4">
                      <legend className="px-1 font-semibold text-foreground">
                        Are you legally authorized to work in the hiring country? *
                      </legend>
                      {(["Yes", "No", "Require sponsorship"] as const).map((opt) => (
                        <label key={opt} className="flex items-center gap-2 text-foreground">
                          <input
                            type="radio"
                            name="demo-work-auth"
                            checked={formState.workAuthRadio === opt}
                            onChange={() => setFormState((p) => ({ ...p, workAuthRadio: opt }))}
                          />
                          {opt}
                        </label>
                      ))}
                    </fieldset>

                    {activeBundle.scenario === "unsupported-fields" && (
                      <div className="rounded-lg border border-status-warning/40 bg-status-warning/10 p-3.5">
                        <p className="flex items-center gap-1.5 font-semibold text-status-warning">
                          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                          Unsupported Custom Portal Widget Detected
                        </p>
                        <p className="mt-1 text-foreground-secondary">
                          Interactive Canvas / Captcha fields are never bypassed by MINI Apply
                          Agent.
                        </p>
                      </div>
                    )}

                    <label className="flex items-center gap-2 rounded-lg border border-border bg-secondary p-3.5 text-foreground">
                      <input
                        type="checkbox"
                        checked={formState.confirmAccuracyCheck}
                        onChange={(e) =>
                          setFormState((p) => ({
                            ...p,
                            confirmAccuracyCheck: e.target.checked,
                          }))
                        }
                      />
                      I have reviewed all autofilled fields and attached resume accuracy before any
                      final submission.
                    </label>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={!formState.confirmAccuracyCheck || !selectedIsEligible}
                        onClick={() =>
                          notify({
                            tone: "info",
                            title: "UI Demonstration Complete — Not Submitted",
                            description:
                              "Live external job portal submission is deferred; final action always remains under candidate control.",
                          })
                        }
                      >
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Preview Manual Final Check (UI Only)
                      </Button>

                      <span className="inline-flex items-center gap-1 text-[11px] text-foreground-muted">
                        <Sparkles
                          className="h-3.5 w-3.5 text-accent-secondary"
                          aria-hidden="true"
                        />
                        Zero unattended submission
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between border-t border-border pt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={step === 1}
                    onClick={() => setStep((s) => Math.max(1, s - 1))}
                  >
                    Previous Section
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={step === 4}
                    onClick={() => setStep((s) => Math.min(4, s + 1))}
                  >
                    Next Section
                  </Button>
                </div>
              </div>
            )}
          </Card>

          {/* SIDE-BY-SIDE MINI APPLY AGENT EXTENSION PANEL (380-420px) */}
          <ApplyAgentSidePanel
            bundle={activeBundle}
            resumes={availableResumes}
            onOpenForm={() => {
              setFormOpened(true);
              applySession.openApplicationForm();
            }}
            onAutofill={applyVerifiedFieldsToDemoForm}
            onSelectResume={(rid) => {
              applySession.selectResume(rid);
              const matched = availableResumes.find((r) => r.id === rid);
              if (matched && canReleaseResumeRecord(matched)) {
                setFormState((p) => ({
                  ...p,
                  attachedResumeLabel: `${matched.title} (${matched.currentVersion})`,
                }));
              }
            }}
            onAttachResume={(rid) => {
              const matched = availableResumes.find((r) => r.id === rid);
              if (matched && canReleaseResumeRecord(matched)) {
                setFormState((p) => ({
                  ...p,
                  attachedResumeLabel: `${matched.title} (${matched.currentVersion})`,
                }));
                notify({ tone: "success", title: "Validated resume attached to demo form" });
              }
            }}
            onUpdateField={(id, val, nextStatus) => {
              applySession.updateField(id, val, nextStatus);
              if (id === "fld-phone") setFormState((p) => ({ ...p, phone: val }));
              if (id === "fld-university-custom")
                setFormState((p) => ({ ...p, customUniversity: val }));
              if (id === "fld-sat-act") setFormState((p) => ({ ...p, satActScore: val }));
            }}
            onConfirmField={(id) => {
              applySession.confirmField(id);
              notify({ tone: "success", title: "Field confirmed by candidate" });
            }}
            onSaveProgress={() =>
              notify({ tone: "info", title: "Demo session progress updated locally" })
            }
            onTrackApplication={() =>
              notify({
                tone: "success",
                title: "Application preview recorded without submission",
              })
            }
          />
        </div>
      </main>
    </div>
  );
}
