"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FileWarning,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import type { CareerDocumentRecord, ExtractedFieldReview } from "@/lib/career/types";

interface PreviewContentProps {
  doc: CareerDocumentRecord;
  zoom: number;
  page: number;
}

function DocumentPreviewCanvas({ doc, zoom, page }: PreviewContentProps) {
  if (doc.previewUnavailableReason) {
    return (
      <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-lg border border-border bg-secondary p-6 text-center">
        <FileWarning className="h-8 w-8 text-status-warning" aria-hidden="true" />
        <p className="mt-3 font-display text-sm font-semibold text-foreground">
          Preview unavailable for {doc.fileType}
        </p>
        <p className="mt-1 max-w-sm text-xs leading-relaxed text-foreground-secondary">
          {doc.previewUnavailableReason}
        </p>
      </div>
    );
  }

  if (
    doc.objectUrl &&
    (doc.fileType === "PNG" || doc.fileType === "JPG" || doc.fileType === "JPEG")
  ) {
    return (
      <div className="flex min-h-[280px] items-center justify-center overflow-auto rounded-lg border border-border bg-secondary p-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={doc.objectUrl}
          alt={doc.fileName}
          style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
          className="max-h-[420px] rounded object-contain transition-transform"
        />
      </div>
    );
  }

  if (doc.objectUrl && doc.fileType === "PDF") {
    return (
      <div className="h-[420px] overflow-hidden rounded-lg border border-border bg-secondary">
        <iframe src={doc.objectUrl} title={doc.fileName} className="h-full w-full" />
      </div>
    );
  }

  return (
    <div className="overflow-auto rounded-lg border border-border bg-secondary p-5">
      <div
        style={{ transform: `scale(${zoom})`, transformOrigin: "top left" }}
        className="space-y-3 rounded-md border border-border bg-card p-5 text-xs transition-transform"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border pb-2">
          <span className="min-w-0 truncate font-mono font-semibold text-foreground">
            {doc.fileName}
          </span>
          <Badge variant="neutral" className="shrink-0 whitespace-nowrap">
            Page {page} of 1
          </Badge>
        </div>
        {doc.previewLines.length === 0 ? (
          <p className="text-foreground-muted">
            {doc.failureReason || "No preview lines available."}
          </p>
        ) : (
          doc.previewLines.map((line, index) => (
            <p key={index} className="leading-relaxed text-foreground-secondary">
              {line}
            </p>
          ))
        )}
      </div>
    </div>
  );
}

interface PreviewDrawerProps {
  doc: CareerDocumentRecord | null;
  onClose: () => void;
  onOpenExtractionReview: (doc: CareerDocumentRecord) => void;
}

export function DocumentPreviewDrawer({
  doc,
  onClose,
  onOpenExtractionReview,
}: PreviewDrawerProps) {
  const [zoom, setZoom] = React.useState(1);
  const [page, setPage] = React.useState(1);

  React.useEffect(() => {
    setZoom(1);
    setPage(1);
  }, [doc?.id]);

  if (!doc) return null;

  return (
    <div
      className="fixed inset-0 z-modal flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Preview ${doc.fileName}`}
    >
      <div
        className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-border bg-card shadow-elevated">
        <div className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="neutral">{doc.fileType}</Badge>
              <Badge variant="accent">{doc.category}</Badge>
              <span className="font-mono text-xs text-foreground-muted">{doc.fileSizeLabel}</span>
            </div>
            <h3 className="font-display text-lg font-bold text-foreground">{doc.fileName}</h3>
          </div>
          <button
            type="button"
            aria-label="Close document preview"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/50 px-5 py-2.5 text-xs">
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Zoom out preview"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.25).toFixed(2))))}
              className="h-8 w-8"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="w-12 text-center font-mono">{Math.round(zoom * 100)}%</span>
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Zoom in preview"
              onClick={() => setZoom((z) => Math.min(1.5, Number((z + 0.25).toFixed(2))))}
              className="h-8 w-8"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="h-8 w-8"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </Button>
            <span className="font-mono text-foreground-secondary">Page {page} / 1</span>
            <Button
              type="button"
              size="icon"
              variant="outline"
              aria-label="Next page"
              disabled
              className="h-8 w-8"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          <DocumentPreviewCanvas doc={doc} zoom={zoom} page={page} />

          <div className="rounded-lg border border-border bg-secondary p-4 text-xs">
            <p className="font-semibold text-foreground">
              Related Career Memory Records ({doc.relatedMemoryIds.length})
            </p>
            <p className="mt-1 text-foreground-secondary">
              Processing status:{" "}
              <span className="font-medium text-foreground">{doc.processingStatus}</span> •
              Verification:{" "}
              <span className="font-medium text-foreground">{doc.verificationStatus}</span>
            </p>
            {doc.relatedMemoryIds.length > 0 && (
              <Link
                href={`/memory?doc=${doc.id}`}
                onClick={onClose}
                className="mt-2 inline-flex items-center gap-1.5 font-medium text-accent-secondary hover:underline"
              >
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                Inspect linked Career Memory records
              </Link>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 border-t border-border p-4">
          <Button type="button" variant="outline" onClick={onClose}>
            Close
          </Button>
          {doc.extractedFields.length > 0 && (
            <Button
              type="button"
              onClick={() => {
                onClose();
                onOpenExtractionReview(doc);
              }}
            >
              Open Extraction Review
            </Button>
          )}
        </div>
      </aside>
    </div>
  );
}

interface ExtractionReviewModalProps {
  doc: CareerDocumentRecord | null;
  onClose: () => void;
  onUpdateField: (
    docId: string,
    fieldId: string,
    status: ExtractedFieldReview["status"],
    correctedValue?: string
  ) => void;
  onConfirmAllPending: (docId: string) => void;
}

export function DocumentExtractionReviewModal({
  doc,
  onClose,
  onUpdateField,
  onConfirmAllPending,
}: ExtractionReviewModalProps) {
  const [edits, setEdits] = React.useState<Record<string, string>>({});

  React.useEffect(() => {
    setEdits({});
  }, [doc?.id]);

  if (!doc) return null;

  return (
    <Dialog open={Boolean(doc)} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <DialogTitle>Extraction Review — {doc.fileName}</DialogTitle>
            <Badge variant="neutral" className="font-mono text-[10px]">
              Illustrative Fixture (No Real OCR Executed)
            </Badge>
          </div>
          <DialogDescription>
            Confirm, correct, or reject individual extracted fields before syncing into Career
            Memory.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            <p className="font-mono text-[11px] uppercase text-foreground-muted">
              Original Document Preview
            </p>
            <DocumentPreviewCanvas doc={doc} zoom={1} page={1} />
          </div>

          <div className="space-y-3 lg:col-span-7">
            <p className="font-mono text-[11px] uppercase text-foreground-muted">
              Extracted Structured Fields ({doc.extractedFields.length})
            </p>

            {doc.extractedFields.length === 0 ? (
              <p className="rounded-md border border-border bg-secondary p-4 text-xs text-foreground-muted">
                No extracted fields exist for this document. Real OCR extraction runs once backend
                document processing is connected.
              </p>
            ) : (
              doc.extractedFields.map((field) => (
                <div
                  key={field.id}
                  className="space-y-2.5 rounded-lg border border-border bg-secondary p-3.5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="font-semibold text-foreground">{field.fieldLabel}</span>
                      <span className="ml-2 text-[11px] text-foreground-muted">
                        → {field.targetCategory}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {field.hasConflict && (
                        <Badge variant="error">
                          <AlertTriangle className="h-3 w-3" />
                          Conflict
                        </Badge>
                      )}
                      <Badge
                        variant={
                          field.status === "confirmed" || field.status === "corrected"
                            ? "success"
                            : field.status === "rejected"
                              ? "neutral"
                              : "warning"
                        }
                      >
                        {field.status}
                      </Badge>
                    </div>
                  </div>

                  <p className="rounded bg-card px-2.5 py-1.5 font-mono text-foreground">
                    {field.value}
                  </p>

                  {field.hasConflict && field.conflictId && (
                    <Link
                      href={`/memory?conflict=${field.conflictId}`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 font-medium text-status-warning hover:underline"
                    >
                      Open conflict resolution in Career Memory
                    </Link>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => onUpdateField(doc.id, field.id, "confirmed")}
                      >
                        <Check className="h-3 w-3 text-status-success" />
                        Confirm
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => onUpdateField(doc.id, field.id, "rejected")}
                      >
                        <X className="h-3 w-3 text-status-error" />
                        Reject
                      </Button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Input
                        aria-label={`Correct ${field.fieldLabel}`}
                        placeholder="Correct value..."
                        value={edits[field.id] ?? ""}
                        onChange={(e) =>
                          setEdits((prev) => ({ ...prev, [field.id]: e.target.value }))
                        }
                        className="h-8 w-36 text-xs"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={!(edits[field.id] ?? "").trim()}
                        onClick={() =>
                          onUpdateField(doc.id, field.id, "corrected", edits[field.id])
                        }
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                </div>
              ))
            )}

            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-3">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Review Later
              </Button>
              {doc.extractedFields.some((f) => f.status === "pending") && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    onConfirmAllPending(doc.id);
                    onClose();
                  }}
                >
                  Confirm Selected Fields
                </Button>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

interface DeleteDocDialogProps {
  doc: CareerDocumentRecord | null;
  onClose: () => void;
  onConfirmDelete: (doc: CareerDocumentRecord) => void;
}

export function DocumentDeleteDialog({ doc, onClose, onConfirmDelete }: DeleteDocDialogProps) {
  if (!doc) return null;

  return (
    <Dialog open={Boolean(doc)} onOpenChange={onClose}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remove document from session?</DialogTitle>
          <DialogDescription>
            Removing <strong>{doc.fileName}</strong> clears its temporary entry in this preview
            session.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-3 space-y-2 rounded-md border border-status-warning/40 bg-status-warning/10 p-3 text-xs text-foreground">
          <p>
            Associated Career Memory records:{" "}
            <strong className="font-mono">{doc.relatedMemoryIds.length}</strong>
          </p>
          <p className="text-foreground-secondary">
            Supporting evidence badges for linked skills, credentials, or education records will
            reflect that this document was removed from session memory.
          </p>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={() => {
              onConfirmDelete(doc);
              onClose();
            }}
          >
            Remove Document
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
