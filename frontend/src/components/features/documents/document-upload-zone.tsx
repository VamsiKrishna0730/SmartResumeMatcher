"use client";

import * as React from "react";
import { AlertTriangle, FileText, Trash2, UploadCloud, X } from "lucide-react";

import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  type CareerDocumentRecord,
  DOCUMENT_CATEGORIES,
  type DocumentCategory,
} from "@/lib/career/types";

const ALLOWED_EXTENSIONS = new Set(["PDF", "DOCX", "PNG", "JPG", "JPEG"]);
const DEFAULT_MAX_BYTES = 5 * 1024 * 1024; // 5 MB configurable preview limit

interface DocumentUploadZoneProps {
  existingFileNames: string[];
  onStageDocuments: (docs: CareerDocumentRecord[]) => void;
  disabled?: boolean;
}

export function DocumentUploadZone({
  existingFileNames,
  onStageDocuments,
  disabled = false,
}: DocumentUploadZoneProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = React.useState<DocumentCategory>("Existing resume");
  const [maxSizeMb, setMaxSizeMb] = React.useState(5);
  const [dragActive, setDragActive] = React.useState(false);
  const [stagedQueue, setStagedQueue] = React.useState<CareerDocumentRecord[]>([]);
  const [validationError, setValidationError] = React.useState<string | null>(null);
  const [duplicateWarning, setDuplicateWarning] = React.useState<string | null>(null);

  const stagedQueueRef = React.useRef<CareerDocumentRecord[]>([]);
  stagedQueueRef.current = stagedQueue;

  React.useEffect(() => {
    return () => {
      stagedQueueRef.current.forEach((item) => {
        if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
      });
    };
  }, []);

  const maxBytes = maxSizeMb * 1024 * 1024 || DEFAULT_MAX_BYTES;

  const processSelectedFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setValidationError(null);
    setDuplicateWarning(null);

    const accepted: CareerDocumentRecord[] = [];
    const errors: string[] = [];
    const duplicates: string[] = [];

    Array.from(fileList).forEach((file, idx) => {
      const ext = file.name.split(".").pop()?.toUpperCase() ?? "";
      if (!ALLOWED_EXTENSIONS.has(ext)) {
        errors.push(`"${file.name}" is unsupported. Allowed: PDF, DOCX, PNG, JPG, JPEG.`);
        return;
      }
      if (file.size > maxBytes) {
        errors.push(
          `"${file.name}" exceeds the ${maxSizeMb} MB limit (${(file.size / (1024 * 1024)).toFixed(2)} MB).`
        );
        return;
      }

      const lower = file.name.toLowerCase();
      if (
        existingFileNames.some((n) => n.toLowerCase() === lower) ||
        stagedQueue.some((d) => d.fileName.toLowerCase() === lower)
      ) {
        duplicates.push(file.name);
      }

      const fileType = ext as CareerDocumentRecord["fileType"];
      const canPreviewLocally =
        fileType === "PNG" || fileType === "JPG" || fileType === "JPEG" || fileType === "PDF";
      const objectUrl = canPreviewLocally ? URL.createObjectURL(file) : undefined;

      accepted.push({
        id: `doc-local-${Date.now()}-${idx}`,
        fileName: file.name,
        category,
        fileType,
        fileSizeBytes: file.size,
        fileSizeLabel:
          file.size >= 1024 * 1024
            ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
            : `${Math.max(1, Math.round(file.size / 1024))} KB`,
        dateAdded: new Date().toISOString().slice(0, 10),
        dateSortValue: Number(new Date().toISOString().slice(0, 10).replace(/-/g, "")),
        processingStatus: "Selected",
        verificationStatus: "Awaiting confirmation",
        isTemporarySelection: true,
        objectUrl,
        previewUnavailableReason:
          fileType === "DOCX"
            ? "DOCX inline preview is unavailable locally in the browser."
            : undefined,
        previewLines: [
          `Local browser selection: ${file.name} (${category})`,
          "Real upload, OCR, and structured extraction are pending backend integration.",
        ],
        extractedFields: [],
        relatedMemoryIds: [],
      });
    });

    if (errors.length > 0) {
      setValidationError(errors.join(" "));
    }
    if (duplicates.length > 0) {
      setDuplicateWarning(
        `Duplicate filename notice: ${duplicates.join(", ")} already exists in your library.`
      );
    }
    if (accepted.length > 0) {
      setStagedQueue((prev) => [...prev, ...accepted]);
    }
  };

  const removeStaged = (id: string) => {
    setStagedQueue((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target?.objectUrl) URL.revokeObjectURL(target.objectUrl);
      return prev.filter((item) => item.id !== id);
    });
  };

  const cancelAllStaged = () => {
    stagedQueue.forEach((item) => {
      if (item.objectUrl) URL.revokeObjectURL(item.objectUrl);
    });
    setStagedQueue([]);
    setValidationError(null);
    setDuplicateWarning(null);
  };

  const addQueueToLibrary = () => {
    if (stagedQueue.length === 0) return;
    onStageDocuments(stagedQueue.map((item) => ({ ...item, processingStatus: "Awaiting upload" })));
    // Keep objectUrls alive in library until document is deleted or session closes.
    setStagedQueue([]);
    setDuplicateWarning(null);
  };

  return (
    <Card id="upload-zone" className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Upload Career Documents
          </h2>
          <p className="text-xs text-foreground-secondary">
            Files remain strictly in temporary browser memory. No external upload or simulated OCR
            runs automatically.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <label htmlFor="upload-cat" className="text-foreground-muted">
            Category:
          </label>
          <select
            id="upload-cat"
            value={category}
            disabled={disabled}
            onChange={(e) => setCategory(e.target.value as DocumentCategory)}
            className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
          >
            {DOCUMENT_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>

          <label htmlFor="upload-max-mb" className="text-foreground-muted">
            Max MB:
          </label>
          <select
            id="upload-max-mb"
            value={maxSizeMb}
            disabled={disabled}
            onChange={(e) => setMaxSizeMb(Number(e.target.value))}
            className="h-9 rounded-md border border-border bg-secondary px-2 text-xs text-foreground"
          >
            <option value={2}>2 MB</option>
            <option value={5}>5 MB</option>
            <option value={10}>10 MB</option>
          </select>
        </div>
      </div>

      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label="Select or drop career documents"
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          if (!disabled) setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (!disabled) processSelectedFiles(e.dataTransfer.files);
        }}
        className={`mt-4 flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-6 py-8 text-center transition-colors ${
          dragActive
            ? "border-accent-cyan bg-elevated"
            : "border-active/55 bg-secondary/70 hover:bg-elevated/70"
        } ${disabled ? "cursor-not-allowed opacity-50" : ""}`}
      >
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent-secondary">
          <UploadCloud className="h-5 w-5" aria-hidden="true" />
        </div>
        <p className="mt-3 text-sm font-medium text-foreground">
          Drop PDF, DOCX, PNG, JPG, or JPEG files here, or click to browse
        </p>
        <p className="mt-1 text-xs text-foreground-muted">
          Multiple files supported • Limit {maxSizeMb} MB per file • Staged locally only
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          aria-label="Choose career documents"
          accept=".pdf,.docx,.png,.jpg,.jpeg"
          className="hidden"
          onChange={(e) => {
            processSelectedFiles(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {validationError && (
        <div className="mt-4">
          <ErrorState
            title="File validation error"
            code="invalid_file"
            message={validationError}
            onRetry={() => setValidationError(null)}
          />
        </div>
      )}

      {duplicateWarning && (
        <div
          role="status"
          className="mt-4 flex items-center justify-between gap-2 rounded-md border border-status-warning/40 bg-status-warning/10 px-3.5 py-2.5 text-xs text-foreground"
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0 text-status-warning" aria-hidden="true" />
            {duplicateWarning}
          </span>
          <button
            type="button"
            aria-label="Dismiss duplicate warning"
            onClick={() => setDuplicateWarning(null)}
            className="rounded p-1 hover:bg-card"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {stagedQueue.length > 0 && (
        <div className="mt-4 space-y-3 rounded-lg border border-border bg-secondary p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-foreground">
              Selected Files ({stagedQueue.length}) — Status: Selected
            </p>
            <div className="flex items-center gap-2">
              <Button type="button" size="sm" variant="ghost" onClick={cancelAllStaged}>
                Cancel selection
              </Button>
              <Button type="button" size="sm" onClick={addQueueToLibrary}>
                Stage as Awaiting Upload
              </Button>
            </div>
          </div>
          <div className="space-y-2">
            {stagedQueue.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-md border border-border bg-card px-3 py-2 text-xs"
              >
                <div className="flex items-center gap-2.5">
                  <FileText className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                  <div>
                    <p className="font-medium text-foreground">{item.fileName}</p>
                    <p className="text-[11px] text-foreground-muted">
                      {item.category} • {item.fileType} • {item.fileSizeLabel}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="info">{item.processingStatus}</Badge>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    aria-label={`Remove ${item.fileName}`}
                    onClick={() => removeStaged(item.id)}
                    className="h-7 w-7 text-status-error"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
