"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileCheck2,
  FolderKanban,
  Lock,
  PanelRightClose,
  PanelRightOpen,
  Pencil,
  RefreshCw,
  Save,
  Settings,
  Sparkles,
  Wand2,
} from "lucide-react";

import { MiniAssistantSymbol } from "@/components/brand/mini-assistant-symbol";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import { APPLY_FIELD_GROUP_LABELS, APPLY_FIELD_GROUP_ORDER } from "@/lib/apply-agent/constants";
import type {
  ApplyAgentFieldStatus,
  ApplyAgentWorkspaceBundle,
  DetectedApplicationField,
} from "@/lib/apply-agent/types";
import { canReleaseResumeRecord } from "@/lib/studio/release-eligibility";
import type { StudioResumeRecord } from "@/lib/studio/types";

interface ApplyAgentSidePanelProps {
  bundle: ApplyAgentWorkspaceBundle;
  resumes: StudioResumeRecord[];
  onOpenForm?: () => void;
  onAutofill: () => void;
  onSelectResume: (resumeId: string) => void;
  onAttachResume?: (resumeId: string) => void;
  onUpdateField: (
    fieldId: string,
    value: string,
    nextStatus?: "Filled" | "Verified" | "User corrected" | "Missing"
  ) => void;
  onConfirmField: (fieldId: string) => void;
  onSaveToAnswerLibrary?: (field: DetectedApplicationField) => void;
  onSaveProgress?: () => void;
  onTrackApplication?: () => void;
}

function getStatusBadgeVariant(
  status: ApplyAgentFieldStatus
): "success" | "info" | "warning" | "error" | "accent" | "neutral" {
  switch (status) {
    case "Filled":
      return "accent";
    case "Verified":
      return "success";
    case "Missing":
      return "error";
    case "Requires confirmation":
      return "warning";
    case "User corrected":
      return "info";
    default:
      return "neutral";
  }
}

export function ApplyAgentSidePanel({
  bundle,
  resumes,
  onOpenForm,
  onAutofill,
  onSelectResume,
  onAttachResume,
  onUpdateField,
  onConfirmField,
  onSaveToAnswerLibrary,
  onSaveProgress,
  onTrackApplication,
}: ApplyAgentSidePanelProps) {
  const [collapsed, setCollapsed] = React.useState(false);
  const [changeResumeOpen, setChangeResumeOpen] = React.useState(false);
  const [editingFieldId, setEditingFieldId] = React.useState<string | null>(null);
  const [editDraft, setEditDraft] = React.useState("");
  const [expandedGroup, setExpandedGroup] = React.useState<string | null>("all");
  const [attachedConfirmed, setAttachedConfirmed] = React.useState(false);

  const selectedResume = resumes.find((r) => r.id === bundle.selectedResumeId) ?? null;
  const eligibleResumes = resumes.filter((r) => canReleaseResumeRecord(r));
  const selectedIsEligible = selectedResume ? canReleaseResumeRecord(selectedResume) : false;

  const totalFields = bundle.fields.length;
  const filledCount = bundle.fields.filter(
    (f) => f.status === "Filled" || f.status === "Verified" || f.status === "User corrected"
  ).length;
  const missingCount = bundle.fields.filter((f) => f.status === "Missing").length;
  const missingRequiredCount = bundle.fields.filter(
    (f) => f.required && f.status === "Missing"
  ).length;
  const confirmCount = bundle.fields.filter((f) => f.status === "Requires confirmation").length;
  const unsupportedCount = bundle.fields.filter((f) => f.status === "Unsupported").length;
  const progressPct = totalFields === 0 ? 0 : Math.round((filledCount / totalFields) * 100);

  if (collapsed) {
    return (
      <Card className="flex w-full items-center justify-between gap-3 p-4 lg:w-auto">
        <div className="flex items-center gap-2.5">
          <MiniAssistantSymbol size="sm" state="idle" />
          <span className="font-display text-sm font-bold text-foreground">MINI Apply Agent</span>
        </div>
        <Button
          type="button"
          size="sm"
          variant="outline"
          aria-label="Expand Apply Agent side panel"
          onClick={() => setCollapsed(false)}
        >
          <PanelRightOpen className="h-4 w-4" aria-hidden="true" />
          Expand
        </Button>
      </Card>
    );
  }

  return (
    <aside
      aria-label="MINI Apply Agent browser extension side panel"
      className="w-full max-w-[420px] shrink-0 overflow-hidden rounded-[18px] border border-border bg-card shadow-elevated"
    >
      {/* EXTENSION HEADER */}
      <div className="flex items-center justify-between gap-2 border-b border-border bg-secondary/85 px-4 py-3">
        <div className="flex items-center gap-2.5">
          <MiniAssistantSymbol size="sm" state={bundle.autofillTriggered ? "success" : "idle"} />
          <div>
            <p className="font-display text-sm font-bold text-foreground">MINI Apply Agent</p>
            <p className="text-[10px] text-foreground-muted">
              Local Extension Preview • Manual submission only
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Link
            href="/settings?section=apply-agent"
            aria-label="Apply Agent settings"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated hover:text-foreground"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            aria-label="Collapse Apply Agent panel"
            onClick={() => setCollapsed(true)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated hover:text-foreground"
          >
            <PanelRightClose className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="space-y-4 p-4 text-xs">
        {/* JOB DETECTION */}
        <section className="rounded-xl border border-border bg-secondary/75 p-3.5">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-accent-secondary">
                Detected Job Posting
              </p>
              <h2 className="mt-0.5 font-display text-sm font-bold text-foreground">
                {bundle.detectedJob.jobTitle}
              </h2>
              <p className="text-[11px] text-foreground-secondary">
                {bundle.detectedJob.companyName} • {bundle.detectedJob.location}
              </p>
              <p className="mt-0.5 font-mono text-[10px] text-foreground-muted">
                {bundle.detectedJob.websiteDomain}
              </p>
            </div>
            <Badge variant="info" className="shrink-0 font-mono">
              {bundle.detectedJob.matchPercentage}% Match
            </Badge>
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {onOpenForm ? (
              <Button type="button" size="sm" variant="outline" onClick={onOpenForm}>
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open Application Form
              </Button>
            ) : (
              <Link
                href="/dev/apply-agent-demo"
                className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border bg-card px-2.5 text-[11px] font-medium text-foreground hover:border-active"
              >
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                Open Application Form
              </Link>
            )}
          </div>
        </section>

        {/* RESUME SECTION (STRICT >= 80% ATS GATE ENFORCED) */}
        <section className="rounded-xl border border-border bg-secondary/75 p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
              Resume Attachment
            </span>
            {selectedIsEligible ? (
              <Badge variant="success">
                <FileCheck2 className="mr-1 h-3 w-3" aria-hidden="true" />
                ATS Eligible (&gt;= 80%)
              </Badge>
            ) : (
              <Badge variant="error">
                <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                Locked (&lt; 80% ATS)
              </Badge>
            )}
          </div>

          {selectedResume ? (
            <div className="mt-2 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-semibold text-foreground">{selectedResume.title}</p>
                  <p className="text-[11px] text-foreground-muted">
                    Version {selectedResume.currentVersion} • {selectedResume.validationStatus}
                  </p>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setChangeResumeOpen((v) => !v)}
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  Change Resume
                </Button>
              </div>

              {!selectedIsEligible && (
                <div className="rounded-lg border border-status-error/40 bg-status-error/10 p-2.5 text-[11px] text-foreground">
                  <p className="flex items-center gap-1.5 font-semibold text-status-error">
                    <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Resume Locked — Attachment Disabled
                  </p>
                  <p className="mt-0.5 text-foreground-secondary">
                    Draft content cannot attach or preview until every external ATS provider passes
                    &gt;= 80%. Switch to an eligible released resume below.
                  </p>
                </div>
              )}

              {changeResumeOpen && (
                <div
                  role="region"
                  aria-label="Eligible resume options"
                  className="space-y-1.5 rounded-lg border border-border bg-card p-2.5"
                >
                  <p className="text-[11px] font-semibold text-foreground">
                    Select Eligible Validated Resume ({eligibleResumes.length})
                  </p>
                  {eligibleResumes.length === 0 ? (
                    <p className="text-[11px] text-foreground-muted">
                      No validated resumes passed &gt;= 80% across all required external ATS
                      websites yet.
                    </p>
                  ) : (
                    eligibleResumes.map((cand) => (
                      <button
                        key={cand.id}
                        type="button"
                        onClick={() => {
                          onSelectResume(cand.id);
                          setAttachedConfirmed(true);
                          setChangeResumeOpen(false);
                        }}
                        className={`flex w-full items-center justify-between rounded-md border px-2.5 py-2 text-left text-[11px] ${
                          cand.id === bundle.selectedResumeId
                            ? "border-active bg-accent-soft text-foreground"
                            : "border-border bg-secondary hover:border-active/50"
                        }`}
                      >
                        <div>
                          <p className="font-semibold text-foreground">{cand.title}</p>
                          <p className="text-[10px] text-foreground-muted">
                            {cand.currentVersion} • {cand.targetCompany}
                          </p>
                        </div>
                        <Badge variant="success">Eligible</Badge>
                      </button>
                    ))
                  )}
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant={attachedConfirmed && selectedIsEligible ? "secondary" : "outline"}
                  disabled={!selectedIsEligible}
                  onClick={() => {
                    setAttachedConfirmed(true);
                    onAttachResume?.(selectedResume.id);
                  }}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  {attachedConfirmed && selectedIsEligible ? "Resume Attached" : "Attach Resume"}
                </Button>
                <Link
                  href="/studio/resumes"
                  className="text-[11px] font-medium text-accent-secondary hover:underline"
                >
                  Manage Versions
                </Link>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-foreground-muted">No resume selected.</p>
          )}
        </section>

        {/* PRIMARY AUTOFILL TRIGGER & PROGRESS */}
        <section className="space-y-2.5 rounded-xl border border-active/35 bg-elevated/70 p-3.5">
          <Button type="button" className="w-full" onClick={onAutofill}>
            <Wand2 className="h-4 w-4" aria-hidden="true" />
            Autofill This Form
          </Button>

          <ProgressBar
            value={progressPct}
            label={`Detected fields readiness (${filledCount}/${totalFields})`}
          />

          <div className="grid grid-cols-5 gap-1.5 text-center text-[10px]">
            <div className="rounded border border-border bg-card px-1 py-1.5">
              <p className="font-mono font-bold text-foreground">{totalFields}</p>
              <p className="text-foreground-muted">Total</p>
            </div>
            <div className="rounded border border-border bg-card px-1 py-1.5">
              <p className="font-mono font-bold text-status-success">{filledCount}</p>
              <p className="text-foreground-muted">Filled</p>
            </div>
            <div className="rounded border border-border bg-card px-1 py-1.5">
              <p className="font-mono font-bold text-status-error">{missingCount}</p>
              <p className="text-foreground-muted">Missing</p>
            </div>
            <div className="rounded border border-border bg-card px-1 py-1.5">
              <p className="font-mono font-bold text-status-warning">{confirmCount}</p>
              <p className="text-foreground-muted">Confirm</p>
            </div>
            <div className="rounded border border-border bg-card px-1 py-1.5">
              <p className="font-mono font-bold text-foreground-secondary">{unsupportedCount}</p>
              <p className="text-foreground-muted">Unsup.</p>
            </div>
          </div>
        </section>

        {/* GROUPED FIELD INSPECTOR */}
        <section className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
              Field Mapping &amp; Verification
            </span>
            <button
              type="button"
              onClick={() => setExpandedGroup((g) => (g === "all" ? null : "all"))}
              className="text-[11px] font-medium text-accent-secondary hover:underline"
            >
              {expandedGroup === "all" ? "Collapse groups" : "Expand all groups"}
            </button>
          </div>

          <div className="max-h-[340px] space-y-2 overflow-y-auto pr-1">
            {APPLY_FIELD_GROUP_ORDER.map((group) => {
              const items = bundle.fields.filter((f) => f.group === group);
              if (items.length === 0) return null;
              const isOpen = expandedGroup === "all" || expandedGroup === group;

              return (
                <div key={group} className="rounded-lg border border-border bg-secondary/70">
                  <button
                    type="button"
                    onClick={() => setExpandedGroup((g) => (g === group ? null : group))}
                    className="flex w-full items-center justify-between px-3 py-2 text-left text-[11px] font-semibold text-foreground"
                  >
                    <span>
                      {APPLY_FIELD_GROUP_LABELS[group]} ({items.length})
                    </span>
                    {isOpen ? (
                      <ChevronUp className="h-3.5 w-3.5 text-foreground-muted" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5 text-foreground-muted" />
                    )}
                  </button>

                  {isOpen && (
                    <div className="space-y-2 border-t border-border p-2.5">
                      {items.map((field) => {
                        const isEditing = editingFieldId === field.id;
                        return (
                          <div
                            key={field.id}
                            className="rounded-md border border-border bg-card p-2.5 text-[11px]"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-1.5">
                              <span className="font-medium text-foreground">
                                {field.label}
                                {field.required && <span className="text-status-error"> *</span>}
                              </span>
                              <Badge variant={getStatusBadgeVariant(field.status)}>
                                {field.status}
                              </Badge>
                            </div>

                            {isEditing ? (
                              <div className="mt-2 flex gap-1.5">
                                <input
                                  type="text"
                                  aria-label={`Edit ${field.label}`}
                                  value={editDraft}
                                  onChange={(e) => setEditDraft(e.target.value)}
                                  className="h-7 min-w-0 flex-1 rounded border border-border bg-secondary px-2 text-[11px] text-foreground"
                                />
                                <Button
                                  type="button"
                                  size="sm"
                                  className="h-7 px-2 text-[11px]"
                                  onClick={() => {
                                    onUpdateField(field.id, editDraft, "User corrected");
                                    setEditingFieldId(null);
                                  }}
                                >
                                  <Check className="h-3 w-3" />
                                </Button>
                              </div>
                            ) : (
                              <p className="mt-1 break-words font-mono text-[11px] text-foreground-secondary">
                                {field.value || "(Empty — awaiting candidate input)"}
                              </p>
                            )}

                            <p className="mt-1 text-[10px] text-foreground-muted">
                              {field.sourceNote}
                            </p>

                            {field.reviewPrompt && (
                              <p className="mt-1 flex items-center gap-1 text-[10px] text-status-warning">
                                <AlertTriangle className="h-3 w-3 shrink-0" aria-hidden="true" />
                                {field.reviewPrompt}
                              </p>
                            )}

                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              {field.status !== "Unsupported" && !isEditing && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingFieldId(field.id);
                                    setEditDraft(field.value);
                                  }}
                                  className="inline-flex items-center gap-1 text-[10px] font-medium text-accent-secondary hover:underline"
                                >
                                  <Pencil className="h-2.5 w-2.5" aria-hidden="true" />
                                  Edit answer
                                </button>
                              )}

                              {field.status === "Requires confirmation" && (
                                <button
                                  type="button"
                                  onClick={() => onConfirmField(field.id)}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-status-success hover:underline"
                                >
                                  <Check className="h-2.5 w-2.5" aria-hidden="true" />
                                  Confirm accuracy
                                </button>
                              )}

                              {onSaveToAnswerLibrary &&
                                field.value.trim() &&
                                field.group === "questions" && (
                                  <button
                                    type="button"
                                    onClick={() => onSaveToAnswerLibrary(field)}
                                    className="inline-flex items-center gap-1 text-[10px] font-medium text-accent-cyan hover:underline"
                                  >
                                    <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                                    Save to Library
                                  </button>
                                )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* FINAL APPLICATION REVIEW FOOTER (NO AUTO-SUBMIT) */}
        <section className="rounded-xl border border-border bg-secondary/85 p-3.5">
          <p className="font-semibold text-foreground">Application Review Summary</p>
          <p className="mt-0.5 text-[11px] text-foreground-secondary">
            {missingRequiredCount === 0 && confirmCount === 0 && selectedIsEligible
              ? "Verified fields ready for candidate review. Final submission stays under your direct control."
              : `${missingRequiredCount} required missing • ${confirmCount} pending confirmation • ${
                  selectedIsEligible ? "Resume attached" : "Resume locked"
                }.`}
          </p>

          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="button" size="sm" variant="outline" onClick={onSaveProgress}>
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              Save Progress
            </Button>
            <Button
              type="button"
              size="sm"
              variant="secondary"
              disabled={!selectedIsEligible}
              onClick={onTrackApplication}
            >
              <FolderKanban className="h-3.5 w-3.5" aria-hidden="true" />
              Track Application
            </Button>
          </div>
        </section>
      </div>
    </aside>
  );
}
