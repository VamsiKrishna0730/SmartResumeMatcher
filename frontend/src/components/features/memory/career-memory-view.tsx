"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, CheckCircle2, Clock, Cpu, FileCheck2, Search, WifiOff } from "lucide-react";

import { useCareerSession } from "@/components/features/career/career-session-context";
import {
  MemoryCareerTimeline,
  MemoryConflictResolution,
  MemoryPrivacyCard,
} from "@/components/features/memory/memory-conflict-timeline-privacy";
import { MemoryKnowledgeGraph } from "@/components/features/memory/memory-knowledge-graph";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type {
  CareerMemoryRecord,
  CareerScenarioId,
  CareerWorkspaceBundle,
  MemoryCategory,
  MemoryConflict,
} from "@/lib/career/types";

const EXAMPLE_QUERIES = [
  "Show my Python projects.",
  "Find my cloud certifications.",
  "Show my previous internships.",
  "Which documents support my SQL skills?",
  "Show information awaiting confirmation.",
] as const;

function matchesMemoryQuery(record: CareerMemoryRecord, rawQuery: string): boolean {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return true;
  if (q.includes("awaiting confirmation") || q.includes("pending")) {
    return (
      record.confirmationStatus === "Awaiting confirmation" ||
      record.confirmationStatus === "Extracted"
    );
  }
  if (q.includes("cloud") && q.includes("cert")) {
    return (
      record.category === "certifications" ||
      record.title.toLowerCase().includes("aws") ||
      record.content.toLowerCase().includes("cloud")
    );
  }
  if (q.includes("internship")) {
    return (
      record.content.toLowerCase().includes("intern") ||
      record.title.toLowerCase().includes("intern")
    );
  }
  if (q.includes("sql")) {
    return (
      record.content.toLowerCase().includes("sql") ||
      record.title.toLowerCase().includes("sql") ||
      record.content.toLowerCase().includes("postgresql")
    );
  }
  const tokens = q
    .replace(/[?.!]/g, "")
    .split(/\s+/)
    .filter((word) => word.length > 2 && !["show", "find", "which", "with", "that"].includes(word));
  if (tokens.length === 0) return true;
  const haystack =
    `${record.category} ${record.title} ${record.content} ${record.sourceType} ${record.confirmationStatus}`.toLowerCase();
  return tokens.some((token) => haystack.includes(token));
}

interface CareerMemoryViewProps {
  initialScenarios: Record<CareerScenarioId, CareerWorkspaceBundle>;
}

export function CareerMemoryView({ initialScenarios }: CareerMemoryViewProps) {
  const { notify } = useToast();
  const searchParams = useSearchParams();
  const { bundle, setBundle, switchScenario } = useCareerSession(initialScenarios);

  const [selectedCategory, setSelectedCategory] = React.useState<MemoryCategory | "all">("all");
  const [searchQuery, setSearchQuery] = React.useState("");
  const [editingRecord, setEditingRecord] = React.useState<CareerMemoryRecord | null>(null);
  const [editTitle, setEditTitle] = React.useState("");
  const [editContent, setEditContent] = React.useState("");
  const [deleteRecordId, setDeleteRecordId] = React.useState<string | null>(null);

  const activeBundle = bundle ?? initialScenarios.active;
  const requestedConflict = searchParams.get("conflict");
  const requestedDoc = searchParams.get("doc");

  const filteredRecords = activeBundle.memoryRecords.filter((rec) => {
    const matchesDoc = !requestedDoc || rec.associatedDocumentId === requestedDoc;
    return matchesDoc && matchesMemoryQuery(rec, searchQuery);
  });

  const confirmedCount = activeBundle.memoryRecords.filter(
    (r) =>
      r.confirmationStatus === "Candidate confirmed" || r.confirmationStatus === "Candidate entered"
  ).length;
  const documentSupportedCount = activeBundle.memoryRecords.filter(
    (r) => r.confirmationStatus === "Document supported"
  ).length;
  const pendingCount = activeBundle.memoryRecords.filter(
    (r) => r.confirmationStatus === "Awaiting confirmation" || r.confirmationStatus === "Extracted"
  ).length;
  const conflictCount = activeBundle.conflicts.filter((c) => c.resolution === "unresolved").length;

  const memoryCompleteness =
    activeBundle.memoryRecords.length === 0
      ? 0
      : Math.round(
          ((confirmedCount + documentSupportedCount) / activeBundle.memoryRecords.length) * 100
        );

  const handleConfirmRecord = (id: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        memoryRecords: prev.memoryRecords.map((rec) =>
          rec.id === id
            ? { ...rec, confirmationStatus: "Candidate confirmed", lastUpdated: "Just now" }
            : rec
        ),
      };
    });
    notify({
      tone: "success",
      title: "Memory record confirmed",
      description: "Marked as candidate confirmed in temporary session state.",
    });
  };

  const handleSaveEdit = () => {
    if (!editingRecord || !editTitle.trim() || !editContent.trim()) return;
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        memoryRecords: prev.memoryRecords.map((rec) =>
          rec.id === editingRecord.id
            ? {
                ...rec,
                title: editTitle.trim(),
                content: editContent.trim(),
                confirmationStatus: "Candidate confirmed",
                lastUpdated: "Edited just now",
              }
            : rec
        ),
      };
    });
    setEditingRecord(null);
    notify({ tone: "success", title: "Career Memory record updated" });
  };

  const handleResolveConflict = (
    conflictId: string,
    resolution: MemoryConflict["resolution"],
    manualValue?: string
  ) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        conflicts: prev.conflicts.map((c) =>
          c.id === conflictId ? { ...c, resolution, resolvedValue: manualValue } : c
        ),
        memoryRecords: prev.memoryRecords.map((rec) =>
          rec.id === "mem-edu-nit" && resolution !== "review_later"
            ? {
                ...rec,
                confirmationStatus: "Candidate confirmed",
                lastUpdated: "Resolved just now",
              }
            : rec
        ),
      };
    });
    notify({
      tone: resolution === "review_later" ? "info" : "success",
      title: `Conflict marked: ${resolution.replace("_", " ")}`,
    });
  };

  return (
    <WorkspaceShell
      pageTitle="Career Memory"
      breadcrumbGroup="My Career"
      candidate={activeBundle.shellSummary.candidate}
      jobs={activeBundle.shellSummary.jobs}
      resumes={activeBundle.shellSummary.resumes}
      notifications={activeBundle.shellSummary.notifications}
      isDevPreview={activeBundle.isIllustrativePreview}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Illustrative Career Knowledge</Badge>
            <span className="text-foreground-secondary">
              ChromaDB indexing is deferred; local text filtering and temporary state are active.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="memory-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="memory-scenario"
              value={activeBundle.scenario}
              onChange={(e) => switchScenario(e.target.value as CareerScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Career Memory</option>
              <option value="empty-memory">Empty Career Memory</option>
              <option value="offline">Offline State</option>
              <option value="api-error">API Unavailable</option>
            </select>
          </div>
        </div>

        {activeBundle.connectionState === "offline" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-lg border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs"
          >
            <WifiOff className="h-4 w-4 text-status-warning" aria-hidden="true" />
            <span>Offline mode active — displaying cached Career Memory preview.</span>
          </div>
        )}

        {activeBundle.connectionState === "api-error" ? (
          <ErrorState
            title="Career Memory service unavailable"
            code="memory_unavailable"
            message="Unable to synchronize Career Memory records right now."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <Card className="flex items-center justify-between p-4 sm:col-span-2 lg:col-span-1">
                <div>
                  <p className="text-[11px] font-medium text-foreground-muted">
                    Memory Verification
                  </p>
                  <p className="font-display text-xl font-bold tabular-nums text-foreground">
                    {memoryCompleteness}%
                  </p>
                  <p className="text-[11px] text-foreground-secondary">Distinct from Profile %</p>
                </div>
                <ProgressRing value={memoryCompleteness} size={44} strokeWidth={4} />
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-foreground-muted">
                  <span className="text-[11px] font-medium">Candidate Confirmed</span>
                  <CheckCircle2 className="h-4 w-4 text-status-success" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {confirmedCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">Verified directly by you</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-foreground-muted">
                  <span className="text-[11px] font-medium">Document Supported</span>
                  <FileCheck2 className="h-4 w-4 text-accent-cyan" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {documentSupportedCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">Backed by confirmed docs</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-foreground-muted">
                  <span className="text-[11px] font-medium">Pending Confirmation</span>
                  <Clock className="h-4 w-4 text-status-warning" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {pendingCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">Extracted &amp; unverified</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-foreground-muted">
                  <span className="text-[11px] font-medium">Conflicts / Sync</span>
                  <AlertTriangle
                    className={`h-4 w-4 ${conflictCount > 0 ? "text-status-error" : "text-status-success"}`}
                  />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {conflictCount}
                </p>
                <p className="truncate text-[11px] text-foreground-secondary">
                  {activeBundle.lastMemorySync}
                </p>
              </Card>
            </div>

            <Card className="p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-2">
                  <Cpu className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                  <h2 className="font-display text-base font-semibold text-foreground">
                    Search Career Memory
                  </h2>
                </div>
                <Badge variant="neutral" className="font-mono text-[10px]">
                  Local Text Filter • ChromaDB Semantic Retrieval Pending
                </Badge>
              </div>

              <div className="relative mt-3">
                <Search
                  className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-foreground-muted"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  aria-label="Search career memory records"
                  placeholder="Try: Show my Python projects. / Show information awaiting confirmation."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="h-10 w-full rounded-md border border-border bg-secondary pl-9 pr-3 text-sm text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                />
              </div>

              <div className="mt-3 flex flex-wrap gap-1.5">
                {EXAMPLE_QUERIES.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setSearchQuery(q)}
                    className="rounded-md border border-border bg-secondary px-2.5 py-1 text-xs text-foreground-secondary transition-colors hover:border-active hover:text-foreground"
                  >
                    {q}
                  </button>
                ))}
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    className="rounded-md px-2.5 py-1 text-xs font-medium text-accent-secondary hover:underline"
                  >
                    Clear filter
                  </button>
                )}
              </div>
            </Card>

            <MemoryKnowledgeGraph
              records={filteredRecords}
              selectedCategory={selectedCategory}
              onSelectCategory={setSelectedCategory}
              onConfirmRecord={handleConfirmRecord}
              onEditRecord={(rec) => {
                setEditingRecord(rec);
                setEditTitle(rec.title);
                setEditContent(rec.content);
              }}
              onDeleteRecord={(id) => setDeleteRecordId(id)}
            />

            <MemoryConflictResolution
              conflicts={activeBundle.conflicts}
              highlightedConflictId={requestedConflict}
              onResolve={handleResolveConflict}
            />

            <MemoryCareerTimeline profile={activeBundle.profile} />

            <MemoryPrivacyCard
              onRequestClearPreview={() =>
                notify({
                  tone: "info",
                  title: "Deletion preview only",
                  description:
                    "Full Career Memory and ChromaDB vector deletion activates once backend storage is connected.",
                })
              }
            />
          </>
        )}
      </div>

      <Dialog open={Boolean(editingRecord)} onOpenChange={() => setEditingRecord(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Memory Record</DialogTitle>
            <DialogDescription>
              Corrections update temporary session state and mark the record candidate confirmed.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-3">
            <Input
              label="Record title"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="mem-edit-content"
                className="block text-xs font-medium text-foreground-secondary"
              >
                Content
              </label>
              <textarea
                id="mem-edit-content"
                rows={3}
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditingRecord(null)}>
                Cancel
              </Button>
              <Button onClick={handleSaveEdit}>Save Correction</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteRecordId)} onOpenChange={() => setDeleteRecordId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove Career Memory record?</DialogTitle>
            <DialogDescription>
              This removes the record from temporary session Career Memory only.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteRecordId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                setBundle((prev) =>
                  prev
                    ? {
                        ...prev,
                        memoryRecords: prev.memoryRecords.filter((r) => r.id !== deleteRecordId),
                      }
                    : prev
                );
                setDeleteRecordId(null);
                notify({ tone: "info", title: "Memory record removed from session" });
              }}
            >
              Remove Record
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </WorkspaceShell>
  );
}
