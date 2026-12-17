"use client";

import * as React from "react";
import { Check, Lock, Pencil, Plus, Search, ShieldCheck, Trash2 } from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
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
import { useToast } from "@/components/ui/toast";
import { ANSWER_LIBRARY_CATEGORIES } from "@/lib/apply-agent/constants";
import type { AnswerLibraryCategory, AnswerLibraryEntry } from "@/lib/apply-agent/types";

interface AnswerLibraryPanelProps {
  entries: AnswerLibraryEntry[];
  disabled?: boolean;
  onAdd: (payload: {
    question: string;
    answer: string;
    category: AnswerLibraryCategory;
    sensitiveDeclaration: boolean;
    reusePermitted: boolean;
  }) => void;
  onUpdate: (id: string, patch: Partial<AnswerLibraryEntry>) => void;
  onDelete: (id: string) => void;
}

export function AnswerLibraryPanel({
  entries,
  disabled = false,
  onAdd,
  onUpdate,
  onDelete,
}: AnswerLibraryPanelProps) {
  const { notify } = useToast();
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("all");
  const [newQ, setNewQ] = React.useState("");
  const [newA, setNewA] = React.useState("");
  const [newCat, setNewCat] = React.useState<AnswerLibraryCategory>("Custom application questions");
  const [isSensitive, setIsSensitive] = React.useState(false);

  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [editAnswerDraft, setEditAnswerDraft] = React.useState("");
  const [confirmDeleteEntry, setConfirmDeleteEntry] = React.useState<AnswerLibraryEntry | null>(
    null
  );
  const [confirmSensitiveEntry, setConfirmSensitiveEntry] =
    React.useState<AnswerLibraryEntry | null>(null);

  const filtered = entries.filter((item) => {
    if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newQ.trim() || !newA.trim()) return;
    onAdd({
      question: newQ,
      answer: newA,
      category: newCat,
      sensitiveDeclaration: isSensitive,
      reusePermitted: !isSensitive,
    });
    setNewQ("");
    setNewA("");
    setIsSensitive(false);
    notify({
      tone: "success",
      title: "Saved to Application Answer Library",
      description: isSensitive
        ? "Marked as sensitive declaration requiring explicit confirmation before reuse."
        : "Available in Apply Agent session state.",
    });
  };

  return (
    <div className="space-y-5 text-xs">
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <h2 className="font-display text-lg font-bold text-foreground">
              Application Answer Library
            </h2>
            <p className="text-foreground-secondary">
              Store candidate-approved answers for recurring portal questions. Sensitive
              declarations always require explicit opt-in confirmation before autofill reuse.
            </p>
          </div>
          <Badge variant="neutral">{entries.length} Saved Answers</Badge>
        </div>

        <form onSubmit={handleAdd} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="space-y-1.5 md:col-span-5">
            <label htmlFor="lib-new-q" className="block font-medium text-foreground">
              Application question
            </label>
            <input
              id="lib-new-q"
              type="text"
              placeholder="e.g. Are you open to hybrid schedules?"
              value={newQ}
              disabled={disabled}
              onChange={(e) => setNewQ(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
            />
          </div>

          <div className="space-y-1.5 md:col-span-4">
            <label htmlFor="lib-new-a" className="block font-medium text-foreground">
              Approved answer
            </label>
            <input
              id="lib-new-a"
              type="text"
              placeholder="Verified candidate answer..."
              value={newA}
              disabled={disabled}
              onChange={(e) => setNewA(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-secondary px-3 text-foreground"
            />
          </div>

          <div className="space-y-1.5 md:col-span-3">
            <label htmlFor="lib-new-cat" className="block font-medium text-foreground">
              Category
            </label>
            <select
              id="lib-new-cat"
              value={newCat}
              disabled={disabled}
              onChange={(e) => setNewCat(e.target.value as AnswerLibraryCategory)}
              className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
            >
              {ANSWER_LIBRARY_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 md:col-span-12">
            <label className="flex items-center gap-2 text-foreground-secondary">
              <input
                type="checkbox"
                checked={isSensitive}
                disabled={disabled}
                onChange={(e) => setIsSensitive(e.target.checked)}
              />
              Sensitive personal declaration (requires explicit confirmation before reuse)
            </label>

            <Button type="submit" size="sm" disabled={disabled || !newQ.trim() || !newA.trim()}>
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Save Answer
            </Button>
          </div>
        </form>
      </Card>

      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-foreground-muted"
              aria-hidden="true"
            />
            <input
              type="text"
              aria-label="Search answer library"
              placeholder="Search questions or answers..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="h-9 w-64 rounded-md border border-border bg-secondary pl-8 pr-3 text-foreground"
            />
          </div>

          <select
            aria-label="Filter answer library category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="h-9 rounded-md border border-border bg-secondary px-2.5 text-foreground"
          >
            <option value="all">All Categories ({ANSWER_LIBRARY_CATEGORIES.length})</option>
            {ANSWER_LIBRARY_CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-4 space-y-3">
          {filtered.length === 0 ? (
            <EmptyState
              icon={ShieldCheck}
              title="No matching saved answers"
              description="Clear search or add a candidate-approved answer above."
              actionLabel="Reset Filter"
              onAction={() => {
                setSearch("");
                setCategoryFilter("all");
              }}
            />
          ) : (
            filtered.map((item) => (
              <div key={item.id} className="rounded-lg border border-border bg-secondary/75 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral">{item.category}</Badge>
                      <Badge variant={item.verified ? "success" : "warning"}>
                        {item.verified ? "Verified" : "Pending review"}
                      </Badge>
                      {item.sensitiveDeclaration && (
                        <Badge variant="warning">
                          <Lock className="mr-1 h-3 w-3" aria-hidden="true" />
                          Sensitive Declaration
                        </Badge>
                      )}
                      <span className="text-[11px] text-foreground-muted">
                        • Updated {item.lastUpdated}
                      </span>
                    </div>
                    <h3 className="font-display text-sm font-semibold text-foreground">
                      {item.question}
                    </h3>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={disabled}
                      onClick={() => {
                        setEditingId(item.id);
                        setEditAnswerDraft(item.answer);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Delete ${item.question}`}
                      disabled={disabled}
                      onClick={() => setConfirmDeleteEntry(item)}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-status-error" />
                    </Button>
                  </div>
                </div>

                {editingId === item.id ? (
                  <div className="mt-3 flex gap-2">
                    <input
                      type="text"
                      aria-label={`Edit answer for ${item.question}`}
                      value={editAnswerDraft}
                      onChange={(e) => setEditAnswerDraft(e.target.value)}
                      className="h-9 flex-1 rounded border border-border bg-card px-3 text-foreground"
                    />
                    <Button
                      type="button"
                      size="sm"
                      onClick={() => {
                        onUpdate(item.id, { answer: editAnswerDraft, verified: true });
                        setEditingId(null);
                        notify({ tone: "success", title: "Saved answer updated" });
                      }}
                    >
                      <Check className="h-3.5 w-3.5" />
                      Save
                    </Button>
                  </div>
                ) : (
                  <p className="mt-2 leading-relaxed text-foreground-secondary">{item.answer}</p>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                  <label className="flex items-center gap-2 text-foreground-secondary">
                    <input
                      type="checkbox"
                      checked={item.reusePermitted}
                      disabled={disabled}
                      onChange={(e) => {
                        const nextReuse = e.target.checked;
                        if (nextReuse && item.sensitiveDeclaration && !item.confirmedForReuse) {
                          setConfirmSensitiveEntry(item);
                          return;
                        }
                        onUpdate(item.id, { reusePermitted: nextReuse });
                      }}
                    />
                    Permit autofill reuse for future applications
                  </label>
                  <Badge variant={item.reusePermitted ? "accent" : "neutral"}>
                    {item.reusePermitted ? "Reuse Enabled" : "Manual Review Only"}
                  </Badge>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>

      <Dialog open={Boolean(confirmDeleteEntry)} onOpenChange={() => setConfirmDeleteEntry(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Saved Application Answer?</DialogTitle>
            <DialogDescription>
              This removes &ldquo;{confirmDeleteEntry?.question}&rdquo; from your Answer Library
              session state.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setConfirmDeleteEntry(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              onClick={() => {
                if (confirmDeleteEntry) onDelete(confirmDeleteEntry.id);
                setConfirmDeleteEntry(null);
              }}
            >
              Delete Answer
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(confirmSensitiveEntry)}
        onOpenChange={() => setConfirmSensitiveEntry(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirm Sensitive Declaration Reuse?</DialogTitle>
            <DialogDescription>
              &ldquo;{confirmSensitiveEntry?.question}&rdquo; is flagged as a sensitive declaration
              (work authorization / personal eligibility). Confirm explicit permission before
              allowing prefill suggestions. Final submission still requires manual review.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setConfirmSensitiveEntry(null)}
            >
              Keep Manual Only
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                if (confirmSensitiveEntry) {
                  onUpdate(confirmSensitiveEntry.id, {
                    reusePermitted: true,
                    confirmedForReuse: true,
                  });
                  notify({ tone: "success", title: "Sensitive answer reuse confirmed" });
                }
                setConfirmSensitiveEntry(null);
              }}
            >
              Confirm Explicit Reuse
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
