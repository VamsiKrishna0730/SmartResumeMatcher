"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  FileImage,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  LayoutGrid,
  List,
  Search,
  Trash2,
  WifiOff,
} from "lucide-react";

import { useCareerSession } from "@/components/features/career/career-session-context";
import {
  DocumentDeleteDialog,
  DocumentExtractionReviewModal,
  DocumentPreviewDrawer,
} from "@/components/features/documents/document-preview-review";
import { DocumentUploadZone } from "@/components/features/documents/document-upload-zone";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import {
  type CareerDocumentRecord,
  type CareerScenarioId,
  type CareerWorkspaceBundle,
  DOCUMENT_CATEGORIES,
  type ExtractedFieldReview,
} from "@/lib/career/types";

const WORKFLOW_STAGES = [
  "Selected",
  "Awaiting upload",
  "Uploaded",
  "Extracting text",
  "OCR processing",
  "Structured information extraction",
  "Awaiting candidate confirmation",
  "Confirmed",
  "Career memory synchronization",
  "Failed",
] as const;

interface DocumentManagerViewProps {
  initialScenarios: Record<CareerScenarioId, CareerWorkspaceBundle>;
}

export function DocumentManagerView({ initialScenarios }: DocumentManagerViewProps) {
  const { notify } = useToast();
  const searchParams = useSearchParams();
  const { bundle, setBundle, switchScenario } = useCareerSession(initialScenarios);

  const [viewMode, setViewMode] = React.useState<"grid" | "list">("grid");
  const [search, setSearch] = React.useState("");
  const [categoryFilter, setCategoryFilter] = React.useState<string>("All");
  const [statusFilter, setStatusFilter] = React.useState<string>("All");
  const [sortOrder, setSortOrder] = React.useState<"newest" | "oldest">("newest");

  const [previewDoc, setPreviewDoc] = React.useState<CareerDocumentRecord | null>(null);
  const [reviewDoc, setReviewDoc] = React.useState<CareerDocumentRecord | null>(null);
  const [deleteDoc, setDeleteDoc] = React.useState<CareerDocumentRecord | null>(null);

  const activeBundle = bundle ?? initialScenarios.active;
  const documents = activeBundle.documents;
  const isOfflineOrError = activeBundle.connectionState !== "online";

  React.useEffect(() => {
    const requestedDocId = searchParams.get("doc");
    if (requestedDocId) {
      const found = documents.find((d) => d.id === requestedDocId);
      if (found) {
        setPreviewDoc(found);
      }
    }
  }, [searchParams, documents]);

  const totalCount = documents.length;
  const awaitingCount = documents.filter(
    (d) =>
      d.processingStatus === "Awaiting candidate confirmation" ||
      d.processingStatus === "Awaiting upload" ||
      d.processingStatus === "Selected"
  ).length;
  const confirmedCount = documents.filter((d) => d.processingStatus === "Confirmed").length;
  const failedCount = documents.filter((d) => d.processingStatus === "Failed").length;

  const filtered = documents
    .filter((doc) => {
      const matchesSearch =
        !search.trim() ||
        doc.fileName.toLowerCase().includes(search.toLowerCase()) ||
        doc.category.toLowerCase().includes(search.toLowerCase());
      const matchesCat = categoryFilter === "All" || doc.category === categoryFilter;
      const matchesStatus = statusFilter === "All" || doc.processingStatus === statusFilter;
      return matchesSearch && matchesCat && matchesStatus;
    })
    .sort((a, b) =>
      sortOrder === "newest" ? b.dateSortValue - a.dateSortValue : a.dateSortValue - b.dateSortValue
    );

  const handleStageDocuments = (added: CareerDocumentRecord[]) => {
    setBundle((prev) => (prev ? { ...prev, documents: [...added, ...prev.documents] } : prev));
    notify({
      tone: "info",
      title: `${added.length} document(s) staged locally`,
      description: "Kept in browser memory only with status Awaiting upload.",
    });
  };

  const handleUpdateField = (
    docId: string,
    fieldId: string,
    status: ExtractedFieldReview["status"],
    correctedValue?: string
  ) => {
    setBundle((prev) => {
      if (!prev) return prev;
      const nextDocs = prev.documents.map((doc) => {
        if (doc.id !== docId) return doc;
        const nextFields = doc.extractedFields.map((f) =>
          f.id === fieldId ? { ...f, status, value: correctedValue?.trim() || f.value } : f
        );
        const anyPending = nextFields.some((f) => f.status === "pending");
        return {
          ...doc,
          extractedFields: nextFields,
          processingStatus: anyPending ? doc.processingStatus : ("Confirmed" as const),
          verificationStatus: anyPending ? doc.verificationStatus : ("Document supported" as const),
        };
      });
      const updatedReview = nextDocs.find((d) => d.id === docId) ?? null;
      setReviewDoc(updatedReview);
      return { ...prev, documents: nextDocs };
    });
  };

  const handleConfirmAllPending = (docId: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        documents: prev.documents.map((doc) =>
          doc.id === docId
            ? {
                ...doc,
                processingStatus: "Confirmed",
                verificationStatus: "Document supported",
                extractedFields: doc.extractedFields.map((f) =>
                  f.status === "pending" ? { ...f, status: "confirmed" } : f
                ),
              }
            : doc
        ),
      };
    });
    notify({
      tone: "success",
      title: "Extracted fields confirmed",
      description: "Marked confirmed in temporary development state.",
    });
  };

  const handleDeleteDocument = (doc: CareerDocumentRecord) => {
    if (doc.objectUrl) {
      URL.revokeObjectURL(doc.objectUrl);
    }
    setBundle((prev) =>
      prev
        ? {
            ...prev,
            documents: prev.documents.filter((item) => item.id !== doc.id),
          }
        : prev
    );
    notify({
      tone: "info",
      title: `Removed ${doc.fileName}`,
      description: "Cleared from temporary browser session.",
    });
  };

  const getFileIcon = (fileType: CareerDocumentRecord["fileType"]) => {
    if (fileType === "PNG" || fileType === "JPG" || fileType === "JPEG") {
      return FileImage;
    }
    if (fileType === "DOCX") return FileSpreadsheet;
    return FileText;
  };

  const getStatusBadgeVariant = (
    status: CareerDocumentRecord["processingStatus"]
  ): "success" | "warning" | "error" | "info" | "neutral" => {
    if (status === "Confirmed") return "success";
    if (status === "Failed") return "error";
    if (status === "Awaiting candidate confirmation") return "warning";
    if (status === "Selected" || status === "Awaiting upload") return "info";
    return "neutral";
  };

  return (
    <WorkspaceShell
      pageTitle="Document Manager"
      breadcrumbGroup="My Career"
      candidate={activeBundle.shellSummary.candidate}
      jobs={activeBundle.shellSummary.jobs}
      resumes={activeBundle.shellSummary.resumes}
      notifications={activeBundle.shellSummary.notifications}
      isDevPreview={activeBundle.isIllustrativePreview}
      externalOverlayOpen={Boolean(previewDoc || reviewDoc || deleteDoc)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Illustrative Document Workspace</Badge>
            <span className="text-foreground-secondary">
              No external uploads, permanent storage, or live OCR execution occurs in this
              milestone.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="doc-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="doc-scenario"
              value={activeBundle.scenario}
              onChange={(e) => switchScenario(e.target.value as CareerScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Library</option>
              <option value="no-documents">No Uploaded Documents</option>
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
            <span>Offline mode active — file staging and mutating actions are disabled.</span>
          </div>
        )}

        {activeBundle.connectionState === "api-error" ? (
          <ErrorState
            title="Document service unavailable"
            code="documents_unavailable"
            message="Unable to load document metadata from backend storage."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-4">
                <div className="flex items-center justify-between text-foreground-muted">
                  <span className="text-xs font-medium">Total Documents</span>
                  <FolderOpen className="h-4 w-4 text-accent-secondary" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {totalCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">In current session library</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-foreground-muted">
                  <span className="text-xs font-medium">Awaiting Review</span>
                  <Clock className="h-4 w-4 text-status-warning" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {awaitingCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">
                  Requires candidate confirmation
                </p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-foreground-muted">
                  <span className="text-xs font-medium">Confirmed Documents</span>
                  <CheckCircle2 className="h-4 w-4 text-status-success" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {confirmedCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">Supporting Career Memory</p>
              </Card>

              <Card className="p-4">
                <div className="flex items-center justify-between text-foreground-muted">
                  <span className="text-xs font-medium">Failed Processing</span>
                  <AlertCircle className="h-4 w-4 text-status-error" />
                </div>
                <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
                  {failedCount}
                </p>
                <p className="text-[11px] text-foreground-secondary">Requires re-upload</p>
              </Card>
            </div>

            <DocumentUploadZone
              existingFileNames={documents.map((d) => d.fileName)}
              onStageDocuments={handleStageDocuments}
              disabled={isOfflineOrError}
            />

            <Card className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                <p className="font-mono text-[11px] uppercase tracking-wider text-foreground-muted">
                  Document Lifecycle Stages (Pipeline Model)
                </p>
                <Badge variant="neutral">Explicit Confirmation Required</Badge>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WORKFLOW_STAGES.map((stage) => (
                  <Badge key={stage} variant={getStatusBadgeVariant(stage)}>
                    {stage}
                  </Badge>
                ))}
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex flex-col gap-4 border-b border-border pb-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <h2 className="font-display text-lg font-semibold text-foreground">
                    Document Library
                  </h2>
                  <p className="text-xs text-foreground-secondary">
                    Preview files locally, review extracted fields, or inspect linked Career Memory
                    records.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search
                      className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-foreground-muted"
                      aria-hidden="true"
                    />
                    <input
                      type="text"
                      aria-label="Search documents"
                      placeholder="Search filename..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="h-9 w-44 rounded-md border border-border bg-secondary pl-8 pr-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                    />
                  </div>

                  <select
                    aria-label="Filter by document category"
                    value={categoryFilter}
                    onChange={(e) => setCategoryFilter(e.target.value)}
                    className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                  >
                    <option value="All">All categories</option>
                    {DOCUMENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                  >
                    <option value="All">All statuses</option>
                    {WORKFLOW_STAGES.map((stage) => (
                      <option key={stage} value={stage}>
                        {stage}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Sort documents"
                    value={sortOrder}
                    onChange={(e) => setSortOrder(e.target.value as "newest" | "oldest")}
                    className="h-9 rounded-md border border-border bg-secondary px-2.5 text-xs text-foreground"
                  >
                    <option value="newest">Newest first</option>
                    <option value="oldest">Oldest first</option>
                  </select>

                  <div className="flex rounded-md border border-border bg-secondary p-0.5">
                    <button
                      type="button"
                      aria-label="Grid view"
                      aria-pressed={viewMode === "grid"}
                      onClick={() => setViewMode("grid")}
                      className={`rounded p-1.5 ${
                        viewMode === "grid"
                          ? "bg-card text-foreground shadow-card"
                          : "text-foreground-muted hover:text-foreground"
                      }`}
                    >
                      <LayoutGrid className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="List view"
                      aria-pressed={viewMode === "list"}
                      onClick={() => setViewMode("list")}
                      className={`rounded p-1.5 ${
                        viewMode === "list"
                          ? "bg-card text-foreground shadow-card"
                          : "text-foreground-muted hover:text-foreground"
                      }`}
                    >
                      <List className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-5">
                {filtered.length === 0 ? (
                  <EmptyState
                    icon={FolderOpen}
                    title="No documents found"
                    description="Select files in the upload area above or reset filters to view library records."
                  />
                ) : viewMode === "grid" ? (
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                    {filtered.map((doc) => {
                      const FileIcon = getFileIcon(doc.fileType);
                      return (
                        <Card
                          key={doc.id}
                          className="flex flex-col justify-between bg-secondary/70 p-4 transition-colors hover:border-active"
                        >
                          <div className="space-y-3">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
                                  <FileIcon className="h-4 w-4" aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                  <p className="truncate font-display text-sm font-semibold text-foreground">
                                    {doc.fileName}
                                  </p>
                                  <p className="text-[11px] text-foreground-muted">
                                    {doc.fileType} • {doc.fileSizeLabel} • {doc.dateAdded}
                                  </p>
                                </div>
                              </div>
                            </div>

                            <div className="flex flex-wrap gap-1.5">
                              <Badge variant="neutral">{doc.category}</Badge>
                              <Badge variant={getStatusBadgeVariant(doc.processingStatus)}>
                                {doc.processingStatus}
                              </Badge>
                            </div>

                            {doc.failureReason && (
                              <p className="text-[11px] text-status-error">{doc.failureReason}</p>
                            )}

                            <div className="flex items-center justify-between text-[11px] text-foreground-secondary">
                              <span>{doc.relatedMemoryIds.length} linked memory record(s)</span>
                              {doc.relatedMemoryIds.length > 0 && (
                                <Link
                                  href={`/memory?doc=${doc.id}`}
                                  className="font-medium text-accent-secondary hover:underline"
                                >
                                  Memory
                                </Link>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                            <div className="flex items-center gap-1.5">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                onClick={() => setPreviewDoc(doc)}
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                                Preview
                              </Button>
                              {doc.extractedFields.length > 0 && (
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="secondary"
                                  onClick={() => setReviewDoc(doc)}
                                >
                                  Review
                                </Button>
                              )}
                            </div>
                            <Button
                              type="button"
                              size="icon"
                              variant="ghost"
                              disabled={isOfflineOrError}
                              aria-label={`Delete ${doc.fileName}`}
                              onClick={() => setDeleteDoc(doc)}
                              className="h-8 w-8 text-status-error"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-lg border border-border">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-border bg-secondary text-foreground-muted">
                        <tr>
                          <th className="px-3 py-2.5 font-medium">File</th>
                          <th className="px-3 py-2.5 font-medium">Category</th>
                          <th className="px-3 py-2.5 font-medium">Size / Date</th>
                          <th className="px-3 py-2.5 font-medium">Processing</th>
                          <th className="px-3 py-2.5 font-medium">Memory</th>
                          <th className="px-3 py-2.5 text-right font-medium">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filtered.map((doc) => (
                          <tr key={doc.id} className="hover:bg-secondary/60">
                            <td className="px-3 py-3 font-medium text-foreground">
                              {doc.fileName}
                              <span className="ml-2 font-mono text-[10px] text-foreground-muted">
                                {doc.fileType}
                              </span>
                            </td>
                            <td className="px-3 py-3 text-foreground-secondary">{doc.category}</td>
                            <td className="px-3 py-3 font-mono text-foreground-muted">
                              {doc.fileSizeLabel} • {doc.dateAdded}
                            </td>
                            <td className="px-3 py-3">
                              <Badge variant={getStatusBadgeVariant(doc.processingStatus)}>
                                {doc.processingStatus}
                              </Badge>
                            </td>
                            <td className="px-3 py-3 text-foreground-secondary">
                              {doc.relatedMemoryIds.length} record(s)
                            </td>
                            <td className="px-3 py-3 text-right">
                              <div className="inline-flex items-center gap-1.5">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant="outline"
                                  onClick={() => setPreviewDoc(doc)}
                                >
                                  Preview
                                </Button>
                                {doc.extractedFields.length > 0 && (
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="secondary"
                                    onClick={() => setReviewDoc(doc)}
                                  >
                                    Review
                                  </Button>
                                )}
                                <Button
                                  type="button"
                                  size="icon"
                                  variant="ghost"
                                  disabled={isOfflineOrError}
                                  aria-label={`Delete ${doc.fileName}`}
                                  onClick={() => setDeleteDoc(doc)}
                                  className="h-8 w-8 text-status-error"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </Card>
          </>
        )}
      </div>

      <DocumentPreviewDrawer
        doc={previewDoc}
        onClose={() => setPreviewDoc(null)}
        onOpenExtractionReview={(target) => setReviewDoc(target)}
      />

      <DocumentExtractionReviewModal
        doc={reviewDoc}
        onClose={() => setReviewDoc(null)}
        onUpdateField={handleUpdateField}
        onConfirmAllPending={handleConfirmAllPending}
      />

      <DocumentDeleteDialog
        doc={deleteDoc}
        onClose={() => setDeleteDoc(null)}
        onConfirmDelete={handleDeleteDocument}
      />
    </WorkspaceShell>
  );
}
