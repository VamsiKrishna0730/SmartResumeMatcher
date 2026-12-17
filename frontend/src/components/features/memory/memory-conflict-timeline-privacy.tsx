"use client";

import * as React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  FileText,
  Lock,
  Shield,
} from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { CandidateProfileData, MemoryConflict } from "@/lib/career/types";

interface ConflictResolutionSectionProps {
  conflicts: MemoryConflict[];
  highlightedConflictId?: string | null;
  onResolve: (
    conflictId: string,
    resolution: MemoryConflict["resolution"],
    manualValue?: string
  ) => void;
}

export function MemoryConflictResolution({
  conflicts,
  highlightedConflictId,
  onResolve,
}: ConflictResolutionSectionProps) {
  const [manualEdits, setManualEdits] = React.useState<Record<string, string>>({});

  return (
    <Card id="conflicts" className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Conflict Resolution
          </h2>
          <p className="text-xs text-foreground-secondary">
            MINI never automatically overwrites confirmed candidate facts when document extractions
            disagree.
          </p>
        </div>
        <Badge
          variant={conflicts.some((c) => c.resolution === "unresolved") ? "warning" : "success"}
        >
          {conflicts.filter((c) => c.resolution === "unresolved").length} unresolved
        </Badge>
      </div>

      <div className="mt-4 space-y-4">
        {conflicts.length === 0 ? (
          <EmptyState
            icon={Check}
            title="No conflicting career records"
            description="All candidate-entered details align with uploaded supporting documents."
          />
        ) : (
          conflicts.map((conflict) => {
            const isHighlighted = highlightedConflictId === conflict.id;
            return (
              <div
                key={conflict.id}
                className={`rounded-lg border p-4 ${
                  isHighlighted ? "border-active bg-elevated" : "border-border bg-secondary/70"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-status-warning" aria-hidden="true" />
                    <h3 className="font-display text-sm font-semibold text-foreground">
                      {conflict.fieldLabel}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        conflict.resolution === "unresolved" ||
                        conflict.resolution === "review_later"
                          ? "warning"
                          : "success"
                      }
                    >
                      {conflict.resolution.replace("_", " ")}
                    </Badge>
                    <Link
                      href={`/documents?doc=${conflict.associatedDocumentId}`}
                      className="inline-flex items-center gap-1 text-xs font-medium text-accent-secondary hover:underline"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Source doc
                    </Link>
                  </div>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="rounded-md border border-border bg-card p-3 text-xs">
                    <p className="font-mono text-[10px] uppercase text-foreground-muted">
                      Existing Information
                    </p>
                    <p className="mt-1 font-medium text-foreground">{conflict.existingValue}</p>
                    <p className="mt-1 text-[11px] text-foreground-secondary">
                      {conflict.existingSource}
                    </p>
                  </div>

                  <div className="rounded-md border border-status-warning/40 bg-card p-3 text-xs">
                    <p className="font-mono text-[10px] uppercase text-status-warning">
                      Extracted Information
                    </p>
                    <p className="mt-1 font-medium text-foreground">{conflict.extractedValue}</p>
                    <p className="mt-1 text-[11px] text-foreground-secondary">
                      Source: {conflict.extractedSource}
                    </p>
                  </div>
                </div>

                <div className="mt-3 flex flex-col gap-3 border-t border-border pt-3 sm:flex-row sm:items-end sm:justify-between">
                  <div className="flex flex-wrap gap-2">
                    <Button
                      type="button"
                      size="sm"
                      variant="secondary"
                      onClick={() => onResolve(conflict.id, "kept_existing")}
                    >
                      Keep existing
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => onResolve(conflict.id, "accepted_extracted")}
                    >
                      Accept extracted
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => onResolve(conflict.id, "review_later")}
                    >
                      Review later
                    </Button>
                  </div>

                  <div className="flex items-end gap-2">
                    <Input
                      aria-label="Manual correction value"
                      placeholder="Edit manually..."
                      value={manualEdits[conflict.id] ?? ""}
                      onChange={(e) =>
                        setManualEdits((prev) => ({
                          ...prev,
                          [conflict.id]: e.target.value,
                        }))
                      }
                      className="h-9 w-44 text-xs"
                    />
                    <Button
                      type="button"
                      size="sm"
                      disabled={!(manualEdits[conflict.id] ?? "").trim()}
                      onClick={() =>
                        onResolve(conflict.id, "edited_manually", manualEdits[conflict.id])
                      }
                    >
                      Save manual
                    </Button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}

interface CareerTimelineProps {
  profile: CandidateProfileData;
}

type TimelineFilter =
  "all" | "education" | "internship" | "employment" | "project" | "certification" | "achievement";

export function MemoryCareerTimeline({ profile }: CareerTimelineProps) {
  const [filter, setFilter] = React.useState<TimelineFilter>("all");
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(() => new Set());

  const events = [
    ...profile.education.map((edu) => ({
      id: edu.id,
      type: "education" as const,
      date: edu.startDate,
      dateRange: `${edu.startDate} – ${edu.currentlyStudying ? "Present" : edu.endDate}`,
      title: `${edu.degree} — ${edu.institution}`,
      subtitle: edu.specialization || edu.university,
      detail: `Grade: ${edu.gradeOrGpa || "N/A"} • Coursework: ${edu.coursework.join(", ") || "None listed"}`,
    })),
    ...profile.experience.map((exp) => ({
      id: exp.id,
      type: exp.employmentType === "Internship" ? ("internship" as const) : ("employment" as const),
      date: exp.startDate,
      dateRange: `${exp.startDate} – ${exp.currentlyWorking ? "Present" : exp.endDate}`,
      title: `${exp.jobTitle} @ ${exp.companyName}`,
      subtitle: `${exp.employmentType} • ${exp.location}`,
      detail: exp.responsibilities.join(" ") || exp.technologies.join(", "),
    })),
    ...profile.projects.map((proj) => ({
      id: proj.id,
      type: "project" as const,
      date: proj.startDate,
      dateRange: `${proj.startDate} – ${proj.endDate}`,
      title: `${proj.title} (${proj.classification})`,
      subtitle: proj.role,
      detail: proj.description,
    })),
    ...profile.certifications.map((cert) => ({
      id: cert.id,
      type: "certification" as const,
      date: cert.issueDate,
      dateRange: cert.issueDate,
      title: cert.name,
      subtitle: cert.issuingOrganization,
      detail: `Credential ID: ${cert.credentialId}`,
    })),
    ...profile.achievements.map((ach) => ({
      id: ach.id,
      type: "achievement" as const,
      date: ach.date,
      dateRange: ach.date,
      title: ach.title,
      subtitle: ach.issuer,
      detail: ach.description,
    })),
  ].sort((a, b) => b.date.localeCompare(a.date));

  const visible = filter === "all" ? events : events.filter((item) => item.type === filter);

  const toggle = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Card id="timeline" className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-foreground">Career Timeline</h2>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              "all",
              "education",
              "internship",
              "employment",
              "project",
              "certification",
              "achievement",
            ] as const
          ).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setFilter(opt)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize ${
                filter === opt
                  ? "bg-accent-primary text-accent-foreground"
                  : "bg-secondary text-foreground-secondary hover:text-foreground"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="pt-5">
          <EmptyState
            icon={Clock}
            title="No timeline entries in this category"
            description="Chronological milestones appear as you add education, experience, projects, or credentials."
          />
        </div>
      ) : (
        <ol className="relative mt-5 space-y-4 border-l border-border pl-5">
          {visible.map((item) => {
            const expanded = expandedIds.has(item.id);
            return (
              <li key={item.id} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[25px] top-4 h-2.5 w-2.5 rounded-full bg-accent-secondary"
                />
                <div className="rounded-lg border border-border bg-secondary/70 p-3.5 text-xs">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="accent" className="capitalize">
                          {item.type}
                        </Badge>
                        <span className="font-mono text-[11px] text-foreground-muted">
                          {item.dateRange}
                        </span>
                      </div>
                      <p className="font-display text-sm font-semibold text-foreground">
                        {item.title}
                      </p>
                      <p className="text-foreground-secondary">{item.subtitle}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggle(item.id)}
                      aria-expanded={expanded}
                      className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] font-medium text-accent-secondary hover:bg-elevated"
                    >
                      {expanded ? "Hide" : "Details"}
                      {expanded ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                  {expanded && (
                    <p className="mt-2.5 border-t border-border pt-2.5 leading-relaxed text-foreground-secondary">
                      {item.detail}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </Card>
  );
}

export function MemoryPrivacyCard({
  onRequestClearPreview,
}: {
  onRequestClearPreview: () => void;
}) {
  return (
    <Card className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-foreground">
            Memory Privacy &amp; Governance
          </h2>
        </div>
        <Badge variant="neutral">
          <Lock className="h-3 w-3" aria-hidden="true" />
          Zero Raw Vectors Exposed
        </Badge>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 text-xs md:grid-cols-3">
        <div className="rounded-md border border-border bg-secondary p-3.5">
          <p className="font-semibold text-foreground">Origin &amp; Confirmation</p>
          <p className="mt-1 leading-relaxed text-foreground-secondary">
            Every record tracks whether it was candidate-entered or extracted from a document.
            Extracted records require explicit confirmation before active use.
          </p>
        </div>
        <div className="rounded-md border border-border bg-secondary p-3.5">
          <p className="font-semibold text-foreground">Intended Usage</p>
          <p className="mt-1 leading-relaxed text-foreground-secondary">
            Confirmed facts power explainable job matching and truthful resume generation only after
            you accept an opportunity.
          </p>
        </div>
        <div className="rounded-md border border-border bg-secondary p-3.5">
          <p className="font-semibold text-foreground">Correction &amp; Deletion</p>
          <p className="mt-1 leading-relaxed text-foreground-secondary">
            You can edit or delete any stored memory record directly. Full ChromaDB vector wiping
            connects with the backend memory milestone.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRequestClearPreview}
            className="mt-3"
          >
            Preview Deletion Request
          </Button>
        </div>
      </div>
    </Card>
  );
}
