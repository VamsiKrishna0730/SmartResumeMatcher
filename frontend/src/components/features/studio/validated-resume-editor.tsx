"use client";

import * as React from "react";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bot,
  CheckCircle2,
  Download,
  History,
  Lock,
  RefreshCw,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { MiniAssistantSymbol } from "@/components/brand/mini-assistant-symbol";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import {
  canReleaseResumeRecord,
  getAssistantSafeResumeContext,
} from "@/lib/studio/release-eligibility";
import type { ReleasedResumeContent, StudioResumeRecord } from "@/lib/studio/types";

const ASSISTANT_COMMAND_CHIPS = [
  "Improve my professional summary.",
  "Highlight my Python experience.",
  "Remove unnecessary information.",
  "Rewrite my project descriptions.",
  "Make the resume more relevant to this job.",
  "Generate another version.",
  "Restore my previous validated version.",
] as const;

interface ValidatedResumeEditorProps {
  resume: StudioResumeRecord | null;
  onClose: () => void;
  onCommitEditAsPending: (resumeId: string, updated: ReleasedResumeContent, reason: string) => void;
  onRequestRegeneration: (resumeId: string, reason: string) => void;
  onRestoreVersion: (resumeId: string, versionNumber: string) => boolean;
}

export function ValidatedResumeEditor({
  resume,
  onClose,
  onCommitEditAsPending,
  onRequestRegeneration,
  onRestoreVersion,
}: ValidatedResumeEditorProps) {
  const { notify } = useToast();
  const [mobileTab, setMobileTab] = React.useState<"left" | "center" | "right">("center");
  const [zoom, setZoom] = React.useState(1);

  const baselineValidated = React.useMemo(() => {
    if (!resume) return null;
    if (resume.releasedContent && canReleaseResumeRecord(resume)) {
      return { version: resume.currentVersion, content: resume.releasedContent };
    }
    const prev = resume.versions.find((v) => v.releasedContent !== null);
    return prev && prev.releasedContent
      ? { version: prev.versionNumber, content: prev.releasedContent }
      : null;
  }, [resume]);

  const [draftContent, setDraftContent] = React.useState<ReleasedResumeContent | null>(
    baselineValidated?.content ?? null
  );
  const [activeSectionId, setActiveSectionId] = React.useState<string>("summary");
  const [hasLocalEdits, setHasLocalEdits] = React.useState(false);
  const [assistantInput, setAssistantInput] = React.useState("");
  const [assistantMessages, setAssistantMessages] = React.useState<
    Array<{ id: string; role: "user" | "assistant"; text: string }>
  >([]);

  React.useEffect(() => {
    setDraftContent(baselineValidated?.content ?? null);
    setHasLocalEdits(false);
    setAssistantMessages([]);
  }, [baselineValidated]);

  React.useEffect(() => {
    if (!resume) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [resume, onClose]);

  if (!resume || !baselineValidated || !draftContent) return null;

  const isExactCurrentReleased =
    resume.currentVersion === baselineValidated.version &&
    canReleaseResumeRecord(resume) &&
    !hasLocalEdits;

  const safeCtx = getAssistantSafeResumeContext(resume);

  const moveSection = (index: number, delta: -1 | 1) => {
    const nextIdx = index + delta;
    if (nextIdx < 0 || nextIdx >= draftContent.sections.length) return;
    const nextSections = [...draftContent.sections];
    const [item] = nextSections.splice(index, 1);
    if (!item) return;
    nextSections.splice(nextIdx, 0, item);
    setDraftContent({ ...draftContent, sections: nextSections });
    setHasLocalEdits(true);
  };

  const updateBullet = (sectionId: string, itemIdx: number, value: string) => {
    setDraftContent({
      ...draftContent,
      sections: draftContent.sections.map((sec) =>
        sec.id === sectionId
          ? {
              ...sec,
              items: sec.items.map((it, idx) => (idx === itemIdx ? value : it)),
            }
          : sec
      ),
    });
    setHasLocalEdits(true);
  };

  const handleSaveAsPendingVersion = () => {
    onCommitEditAsPending(
      resume.id,
      draftContent,
      `Manual candidate edit from ${baselineValidated.version}`
    );
    setHasLocalEdits(false);
    notify({
      tone: "info",
      title: "Created new pending version",
      description: `Saved edits as pending revalidation. Previous validated ${baselineValidated.version} remains preserved.`,
    });
  };

  const handleAssistantSend = (prompt: string) => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
    setAssistantMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: "user", text: trimmed },
      {
        id: `a-${Date.now() + 1}`,
        role: "assistant",
        text: `AI Resume Assistant is integration-pending for ${resume.title} (${baselineValidated.version}). ${safeCtx.safeSummaryNotice} Live modifications will create a new pending version requiring full >= 80% external ATS revalidation.`,
      },
    ]);
    setAssistantInput("");
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-canvas/95 backdrop-blur-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-5 py-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <Badge variant="success">
            <ShieldCheck className="mr-1 h-3 w-3" aria-hidden="true" />
            Released Baseline: {baselineValidated.version}
          </Badge>
          {hasLocalEdits ? (
            <Badge variant="warning">
              <AlertTriangle className="mr-1 h-3 w-3" aria-hidden="true" />
              Unvalidated Manual Edit — Revalidation Required
            </Badge>
          ) : !isExactCurrentReleased ? (
            <Badge variant="warning">
              Viewing {baselineValidated.version} (Current {resume.currentVersion} Pending)
            </Badge>
          ) : null}
          <h2 className="font-display text-base font-bold text-foreground">
            {resume.title} — Validated Resume Editor
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!hasLocalEdits}
            onClick={handleSaveAsPendingVersion}
          >
            <Save className="h-3.5 w-3.5" aria-hidden="true" />
            Save as Pending Version
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!isExactCurrentReleased}
            onClick={() =>
              notify({
                tone: "info",
                title: "PDF export service pending",
                description:
                  "Validated server-side PDF rendering triggers when export services connect.",
              })
            }
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Download PDF
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={!isExactCurrentReleased}
            onClick={() =>
              notify({
                tone: "info",
                title: "DOCX export service pending",
                description:
                  "Validated server-side DOCX rendering triggers when export services connect.",
              })
            }
          >
            Download DOCX
          </Button>
          <button
            type="button"
            aria-label="Close validated editor"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="flex border-b border-border bg-secondary px-4 py-2 text-xs lg:hidden">
        {(
          [
            { id: "left", label: "Sections & Versions" },
            { id: "center", label: "One-Page Preview" },
            { id: "right", label: "AI Assistant" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setMobileTab(tab.id)}
            className={`flex-1 rounded-md py-1.5 font-medium ${
              mobileTab === tab.id ? "bg-card text-foreground" : "text-foreground-muted"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANEL */}
        <aside
          aria-label="Resume sections and version history"
          className={`flex-col space-y-5 overflow-y-auto border-r border-border bg-card p-4 text-xs lg:col-span-3 lg:flex ${
            mobileTab === "left" ? "flex" : "hidden"
          }`}
        >
          <div>
            <p className="font-mono text-[10px] uppercase tracking-wider text-foreground-muted">
              Document Sections &amp; Order
            </p>
            <div className="mt-2 space-y-1.5">
              <button
                type="button"
                onClick={() => setActiveSectionId("summary")}
                className={`w-full rounded border px-2.5 py-2 text-left font-medium ${
                  activeSectionId === "summary"
                    ? "border-active bg-elevated text-foreground"
                    : "border-border bg-secondary text-foreground-secondary"
                }`}
              >
                Professional Summary
              </button>
              {draftContent.sections.map((sec, idx) => (
                <div
                  key={sec.id}
                  className={`flex items-center justify-between gap-1 rounded border px-2.5 py-2 ${
                    activeSectionId === sec.id
                      ? "border-active bg-elevated"
                      : "border-border bg-secondary"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveSectionId(sec.id)}
                    className="min-w-0 flex-1 truncate text-left font-medium text-foreground"
                  >
                    {sec.title}
                  </button>
                  <div className="flex gap-0.5">
                    <button
                      type="button"
                      aria-label={`Move ${sec.title} up`}
                      disabled={idx === 0}
                      onClick={() => moveSection(idx, -1)}
                      className="rounded p-1 text-foreground-muted hover:bg-card disabled:opacity-40"
                    >
                      <ArrowUp className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move ${sec.title} down`}
                      disabled={idx === draftContent.sections.length - 1}
                      onClick={() => moveSection(idx, 1)}
                      className="rounded p-1 text-foreground-muted hover:bg-card disabled:opacity-40"
                    >
                      <ArrowDown className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <label
              htmlFor="editor-page-format"
              className="block font-mono text-[10px] uppercase text-foreground-muted"
            >
              One-Page Format Setting
            </label>
            <select
              id="editor-page-format"
              value={draftContent.pageFormat}
              onChange={(e) => {
                setDraftContent({
                  ...draftContent,
                  pageFormat: e.target.value as "A4" | "Letter",
                });
                setHasLocalEdits(true);
              }}
              className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
            >
              <option value="A4">A4 (Single Full Page)</option>
              <option value="Letter">US Letter (Single Full Page)</option>
            </select>
          </div>

          <div className="space-y-2 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase text-foreground-muted">
                <History className="h-3.5 w-3.5" aria-hidden="true" />
                Version History ({resume.versions.length})
              </span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  onRequestRegeneration(resume.id, "Regeneration requested from Editor");
                  notify({
                    tone: "info",
                    title: "Queued new pending version",
                    description:
                      "Original validated version stays intact while regenerated version awaits validation.",
                  });
                }}
              >
                <RefreshCw className="h-3 w-3" aria-hidden="true" />
                Regenerate
              </Button>
            </div>

            <div className="space-y-2">
              {resume.versions.map((ver) => (
                <div
                  key={ver.versionNumber}
                  className="rounded-lg border border-border bg-secondary/75 p-2.5"
                >
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-mono font-semibold text-foreground">
                      {ver.versionNumber}
                    </span>
                    <Badge variant={ver.releasedContent ? "success" : "warning"}>
                      {ver.releasedContent ? "Validated" : ver.validationStatus}
                    </Badge>
                  </div>
                  <p className="mt-1 text-[11px] text-foreground-secondary">
                    {ver.modificationReason}
                  </p>
                  <p className="mt-0.5 text-[10px] text-foreground-muted">{ver.createdAt}</p>
                  {ver.externalValidationSummary && (
                    <p className="mt-1 text-[10px] text-status-success">
                      {ver.externalValidationSummary}
                    </p>
                  )}
                  {ver.releasedContent && ver.versionNumber !== resume.currentVersion && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="mt-2 h-7 w-full text-[11px]"
                      onClick={() => {
                        if (onRestoreVersion(resume.id, ver.versionNumber)) {
                          notify({
                            tone: "success",
                            title: `Restored validated ${ver.versionNumber}`,
                          });
                        }
                      }}
                    >
                      <RotateCcw className="h-3 w-3" aria-hidden="true" />
                      Restore {ver.versionNumber}
                    </Button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </aside>

        {/* CENTER PANEL */}
        <section
          aria-label="One-page resume preview and manual edit canvas"
          className={`flex-col overflow-y-auto bg-secondary/50 p-4 sm:p-6 lg:col-span-6 lg:flex ${
            mobileTab === "center" ? "flex" : "hidden"
          }`}
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Badge variant="neutral">Single-Column Page 1 of 1 ({draftContent.pageFormat})</Badge>
              {hasLocalEdits && (
                <span className="text-[11px] font-medium text-status-warning">
                  Unsaved local edit — requires revalidation before export
                </span>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Zoom out resume preview"
                onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.1).toFixed(2))))}
                className="h-8 w-8"
              >
                <ZoomOut className="h-3.5 w-3.5" />
              </Button>
              <span className="w-12 text-center font-mono">{Math.round(zoom * 100)}%</span>
              <Button
                type="button"
                size="icon"
                variant="outline"
                aria-label="Zoom in resume preview"
                onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
                className="h-8 w-8"
              >
                <ZoomIn className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>

          <div className="flex-1 overflow-auto rounded-lg border border-border bg-secondary p-4 sm:p-6">
            <div
              style={{ transform: `scale(${zoom})`, transformOrigin: "top center" }}
              className="mx-auto max-w-[680px] rounded border border-slate-300 bg-white p-7 text-slate-900 shadow-elevated transition-transform"
            >
              <header className="border-b border-slate-300 pb-3">
                <h3 className="text-xl font-bold tracking-tight text-slate-900">
                  {draftContent.candidateName}
                </h3>
                <p className="mt-0.5 text-[11px] text-slate-600">{draftContent.contactLine}</p>
              </header>

              <div className="mt-4 space-y-4 text-xs leading-relaxed">
                <section>
                  <h4 className="border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                    Professional Summary
                  </h4>
                  <textarea
                    aria-label="Edit professional summary"
                    rows={Math.max(3, Math.ceil(draftContent.summary.length / 46))}
                    value={draftContent.summary}
                    onChange={(e) => {
                      setDraftContent({ ...draftContent, summary: e.target.value });
                      setHasLocalEdits(true);
                    }}
                    className="mt-1.5 w-full resize-none rounded border border-transparent bg-transparent p-1 text-xs text-slate-800 hover:border-slate-300 focus:border-violet-600 focus:bg-slate-50 focus:outline-none [field-sizing:content]"
                  />
                </section>

                {draftContent.sections.map((sec) => (
                  <section key={sec.id}>
                    <h4 className="border-b border-slate-200 pb-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-800">
                      {sec.title}
                    </h4>
                    <div className="mt-1.5 space-y-1.5">
                      {sec.items.map((item, idx) => (
                        <textarea
                          key={`${sec.id}-${idx}`}
                          aria-label={`Edit ${sec.title} item ${idx + 1}`}
                          rows={Math.max(2, Math.ceil(item.length / 46))}
                          value={item}
                          onChange={(e) => updateBullet(sec.id, idx, e.target.value)}
                          className="w-full resize-none rounded border border-transparent bg-transparent p-1 text-[11px] leading-snug text-slate-800 hover:border-slate-300 focus:border-violet-600 focus:bg-slate-50 focus:outline-none [field-sizing:content]"
                        />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT PANEL */}
        <aside
          aria-label="MINI AI Resume Assistant and validation summary"
          className={`flex-col space-y-4 overflow-y-auto border-l border-border bg-card p-4 text-xs lg:col-span-3 lg:flex ${
            mobileTab === "right" ? "flex" : "hidden"
          }`}
        >
          <div className="flex items-center gap-2.5 border-b border-border pb-3">
            <MiniAssistantSymbol size="sm" state="idle" />
            <div>
              <h3 className="font-display text-sm font-bold text-foreground">
                AI Resume Assistant
              </h3>
              <p className="text-[11px] text-foreground-muted">
                Grounded in verified Career Memory
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-border bg-secondary p-3">
            <p className="flex items-center gap-1.5 font-semibold text-foreground">
              {isExactCurrentReleased ? (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-status-success" aria-hidden="true" />
                  External ATS Validated
                </>
              ) : (
                <>
                  <Lock className="h-3.5 w-3.5 text-status-warning" aria-hidden="true" />
                  Revalidation Guard Active
                </>
              )}
            </p>
            <p className="mt-1 text-[11px] text-foreground-secondary">
              {hasLocalEdits
                ? "Manual changes remain visible only to you and require >= 80% external ATS revalidation."
                : baselineValidated.version === resume.currentVersion
                  ? "All required external ATS checks passed >= 80% on this version."
                  : `Currently editing validated ${baselineValidated.version}; newest draft ${resume.currentVersion} stays locked.`}
            </p>
          </div>

          <div className="space-y-1.5">
            <p className="font-mono text-[10px] uppercase text-foreground-muted">
              Suggested Assistant Commands
            </p>
            <div className="flex flex-wrap gap-1.5">
              {ASSISTANT_COMMAND_CHIPS.map((cmd) => (
                <button
                  key={cmd}
                  type="button"
                  onClick={() => handleAssistantSend(cmd)}
                  className="rounded-md border border-border bg-secondary px-2 py-1 text-left text-[11px] text-foreground-secondary hover:border-active hover:text-foreground"
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>

          <div className="flex min-h-[160px] flex-1 flex-col rounded-lg border border-border bg-secondary p-3">
            <div className="flex-1 space-y-2 overflow-y-auto">
              {assistantMessages.length === 0 ? (
                <div className="flex items-start gap-2 text-[11px] text-foreground-muted">
                  <Bot className="mt-0.5 h-3.5 w-3.5 shrink-0 text-accent-secondary" />
                  <span>
                    Ask MINI to refine verified sections. Modified drafts trigger a new pending
                    version requiring external ATS validation.
                  </span>
                </div>
              ) : (
                assistantMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-md p-2 text-[11px] ${
                      msg.role === "user"
                        ? "bg-accent-soft text-foreground"
                        : "border border-border bg-card text-foreground-secondary"
                    }`}
                  >
                    {msg.text}
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAssistantSend(assistantInput);
              }}
              className="mt-2 flex gap-1.5 border-t border-border pt-2"
            >
              <input
                type="text"
                aria-label="Ask AI Resume Assistant"
                placeholder="Instruction for verified edit..."
                value={assistantInput}
                onChange={(e) => setAssistantInput(e.target.value)}
                className="h-8 min-w-0 flex-1 rounded border border-border bg-card px-2 text-xs text-foreground"
              />
              <Button
                type="submit"
                size="icon"
                aria-label="Send assistant instruction"
                className="h-8 w-8"
              >
                <Send className="h-3.5 w-3.5" />
              </Button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  );
}
