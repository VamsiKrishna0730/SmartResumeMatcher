"use client";

import * as React from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Cpu,
  FileText,
  Pencil,
  RotateCcw,
  Trash2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import type { CareerMemoryRecord, MemoryCategory } from "@/lib/career/types";

const GRAPH_CATEGORIES: Array<{
  id: MemoryCategory;
  label: string;
  angleDeg: number;
  color: string;
}> = [
  { id: "personal", label: "Personal Info", angleDeg: -90, color: "var(--accent-secondary)" },
  { id: "education", label: "Education", angleDeg: -50, color: "var(--status-info)" },
  { id: "experience", label: "Experience", angleDeg: -10, color: "var(--accent-cyan)" },
  { id: "skills", label: "Technical Skills", angleDeg: 30, color: "var(--status-success)" },
  { id: "projects", label: "Projects", angleDeg: 70, color: "var(--accent-secondary)" },
  { id: "certifications", label: "Certifications", angleDeg: 110, color: "var(--status-warning)" },
  { id: "achievements", label: "Achievements", angleDeg: 150, color: "var(--accent-cyan)" },
  { id: "documents", label: "Documents", angleDeg: 190, color: "var(--status-success)" },
  { id: "preferences", label: "Job Preferences", angleDeg: 230, color: "var(--status-info)" },
];

interface MemoryKnowledgeGraphProps {
  records: CareerMemoryRecord[];
  selectedCategory: MemoryCategory | "all";
  onSelectCategory: (category: MemoryCategory | "all") => void;
  onConfirmRecord: (id: string) => void;
  onEditRecord: (record: CareerMemoryRecord) => void;
  onDeleteRecord: (id: string) => void;
}

export function MemoryKnowledgeGraph({
  records,
  selectedCategory,
  onSelectCategory,
  onConfirmRecord,
  onEditRecord,
  onDeleteRecord,
}: MemoryKnowledgeGraphProps) {
  const [viewMode, setViewMode] = React.useState<"graph" | "list" | "table">("graph");
  const [zoom, setZoom] = React.useState(1);
  const [hoveredCategory, setHoveredCategory] = React.useState<MemoryCategory | null>(null);

  const activeCategory: MemoryCategory = selectedCategory === "all" ? "skills" : selectedCategory;

  const activeRecords =
    selectedCategory === "all"
      ? records
      : records.filter((item) => item.category === selectedCategory);

  const countFor = (cat: MemoryCategory) => records.filter((item) => item.category === cat).length;

  return (
    <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      <Card className="p-6 xl:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">
              Interactive Career Knowledge Graph
            </h2>
            <p className="text-xs text-foreground-secondary">
              Select any category node to inspect records, source provenance, and verification
              status.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex rounded-md border border-border bg-secondary p-0.5 text-xs">
              {(["graph", "list", "table"] as const).map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`rounded px-2.5 py-1 font-medium capitalize ${
                    viewMode === mode
                      ? "bg-card text-foreground shadow-card"
                      : "text-foreground-muted hover:text-foreground"
                  }`}
                >
                  {mode}
                </button>
              ))}
            </div>

            {viewMode === "graph" && (
              <div className="flex items-center gap-1">
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="Zoom out knowledge graph"
                  onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.1).toFixed(1))))}
                  className="h-8 w-8"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="Zoom in knowledge graph"
                  onClick={() => setZoom((z) => Math.min(1.3, Number((z + 0.1).toFixed(1))))}
                  className="h-8 w-8"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </Button>
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  aria-label="Reset knowledge graph view"
                  onClick={() => {
                    setZoom(1);
                    onSelectCategory("all");
                  }}
                  className="h-8 w-8"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}
          </div>
        </div>

        {records.length === 0 ? (
          <div className="pt-6">
            <EmptyState
              icon={Cpu}
              title="Career Memory is empty"
              description="Confirm profile records or extracted document facts to populate your Career Knowledge Graph."
            />
          </div>
        ) : viewMode === "graph" ? (
          <div className="mt-4 space-y-3">
            <div className="overflow-hidden rounded-lg border border-border bg-secondary p-3">
              <div
                className="transition-transform duration-normal ease-out"
                style={{ transform: `scale(${zoom})`, transformOrigin: "center center" }}
              >
                <svg
                  viewBox="0 0 640 390"
                  className="mx-auto w-full max-w-[640px]"
                  aria-label="Interactive Career Memory knowledge graph connecting MINI AI Core to 9 career categories"
                >
                  <ellipse
                    cx="320"
                    cy="195"
                    rx="228"
                    ry="142"
                    fill="none"
                    stroke="var(--border-subtle)"
                    strokeDasharray="4 6"
                  />

                  {GRAPH_CATEGORIES.map((node) => {
                    const rad = (node.angleDeg * Math.PI) / 180;
                    const x = 320 + Math.cos(rad) * 228;
                    const y = 195 + Math.sin(rad) * 142;
                    const isSelected = selectedCategory === node.id;
                    const isHovered = hoveredCategory === node.id;

                    return (
                      <line
                        key={`edge-${node.id}`}
                        x1="320"
                        y1="195"
                        x2={x}
                        y2={y}
                        stroke={node.color}
                        strokeOpacity={isSelected || isHovered ? 0.95 : 0.35}
                        strokeWidth={isSelected || isHovered ? 2.2 : 1.25}
                      />
                    );
                  })}

                  <g
                    role="button"
                    tabIndex={0}
                    aria-label="Show all categories"
                    onClick={() => onSelectCategory("all")}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        onSelectCategory("all");
                      }
                    }}
                    className="cursor-pointer"
                  >
                    <circle
                      cx="320"
                      cy="195"
                      r="36"
                      fill="var(--bg-card)"
                      stroke="var(--accent-secondary)"
                      strokeWidth="2.2"
                    />
                    <text
                      x="320"
                      y="191"
                      textAnchor="middle"
                      fill="var(--text-primary)"
                      fontSize="12"
                      fontWeight="700"
                    >
                      MINI
                    </text>
                    <text
                      x="320"
                      y="206"
                      textAnchor="middle"
                      fill="var(--accent-cyan)"
                      fontSize="9"
                    >
                      {records.length} FACTS
                    </text>
                  </g>

                  {GRAPH_CATEGORIES.map((node) => {
                    const rad = (node.angleDeg * Math.PI) / 180;
                    const x = 320 + Math.cos(rad) * 228;
                    const y = 195 + Math.sin(rad) * 142;
                    const count = countFor(node.id);
                    const isSelected = selectedCategory === node.id;

                    return (
                      <g
                        key={node.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`${node.label}: ${count} record(s)`}
                        onMouseEnter={() => setHoveredCategory(node.id)}
                        onMouseLeave={() => setHoveredCategory(null)}
                        onClick={() => onSelectCategory(node.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onSelectCategory(node.id);
                          }
                        }}
                        className="cursor-pointer focus:outline-none"
                      >
                        <rect
                          x={x - 68}
                          y={y - 16}
                          width="136"
                          height="32"
                          rx="10"
                          fill={isSelected ? "var(--bg-elevated)" : "var(--bg-card)"}
                          stroke={isSelected ? node.color : "var(--border-subtle)"}
                          strokeWidth={isSelected ? 2 : 1}
                        />
                        <circle cx={x - 55} cy={y} r="4" fill={node.color} />
                        <text
                          x={x + 6}
                          y={y + 3.5}
                          textAnchor="middle"
                          fill="var(--text-primary)"
                          fontSize="9.5"
                          fontWeight={isSelected ? "700" : "500"}
                        >
                          {node.label} ({count})
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-foreground-muted">
              <span>
                {hoveredCategory
                  ? `Hovering: ${GRAPH_CATEGORIES.find((c) => c.id === hoveredCategory)?.label} (${countFor(hoveredCategory)} records)`
                  : `Showing: ${selectedCategory === "all" ? "All 9 categories" : GRAPH_CATEGORIES.find((c) => c.id === activeCategory)?.label}`}
              </span>
              <span className="font-mono text-[11px]">Zoom: {Math.round(zoom * 100)}%</span>
            </div>
          </div>
        ) : viewMode === "list" ? (
          <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-secondary">
            {GRAPH_CATEGORIES.map((cat) => (
              <li key={cat.id}>
                <button
                  type="button"
                  onClick={() => onSelectCategory(cat.id)}
                  className={`flex w-full items-center justify-between px-4 py-3 text-left text-xs transition-colors ${
                    selectedCategory === cat.id ? "bg-elevated font-semibold" : "hover:bg-card"
                  }`}
                >
                  <span className="flex items-center gap-2.5 text-foreground">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                      aria-hidden="true"
                    />
                    {cat.label}
                  </span>
                  <Badge variant="neutral">{countFor(cat.id)} records</Badge>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-4 overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border bg-secondary text-foreground-muted">
                <tr>
                  <th className="px-3 py-2.5 font-medium">Category</th>
                  <th className="px-3 py-2.5 font-medium">Title</th>
                  <th className="px-3 py-2.5 font-medium">Source</th>
                  <th className="px-3 py-2.5 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {records.map((rec) => (
                  <tr
                    key={rec.id}
                    onClick={() => onSelectCategory(rec.category)}
                    className="cursor-pointer hover:bg-secondary/60"
                  >
                    <td className="px-3 py-2.5 capitalize text-foreground-secondary">
                      {rec.category}
                    </td>
                    <td className="px-3 py-2.5 font-medium text-foreground">{rec.title}</td>
                    <td className="px-3 py-2.5 text-foreground-muted">{rec.sourceType}</td>
                    <td className="px-3 py-2.5">
                      <Badge
                        variant={
                          rec.confirmationStatus === "Conflict detected"
                            ? "error"
                            : rec.confirmationStatus === "Awaiting confirmation"
                              ? "warning"
                              : "success"
                        }
                      >
                        {rec.confirmationStatus}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card className="flex flex-col p-6 xl:col-span-5">
        <div className="flex items-center justify-between gap-2 border-b border-border pb-4">
          <div>
            <h3 className="font-display text-base font-semibold text-foreground">
              {selectedCategory === "all"
                ? "All Career Memory Records"
                : `${GRAPH_CATEGORIES.find((c) => c.id === selectedCategory)?.label ?? "Category"} Records`}
            </h3>
            <p className="text-xs text-foreground-muted">
              {activeRecords.length} record(s) in current view
            </p>
          </div>
          {selectedCategory !== "all" && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onSelectCategory("all")}>
              Show all
            </Button>
          )}
        </div>

        <div className="mt-4 max-h-[430px] flex-1 space-y-3 overflow-y-auto pr-1">
          {activeRecords.length === 0 ? (
            <EmptyState
              icon={Cpu}
              title="No records in this category"
              description="Select another node or add records in My Profile."
            />
          ) : (
            activeRecords.map((rec) => (
              <div
                key={rec.id}
                className="rounded-lg border border-border bg-secondary/70 p-3.5 text-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant="neutral" className="capitalize">
                        {rec.category}
                      </Badge>
                      <Badge
                        variant={
                          rec.confirmationStatus === "Conflict detected"
                            ? "error"
                            : rec.confirmationStatus === "Awaiting confirmation" ||
                                rec.confirmationStatus === "Extracted"
                              ? "warning"
                              : rec.confirmationStatus === "Rejected"
                                ? "neutral"
                                : "success"
                        }
                      >
                        {rec.confirmationStatus}
                      </Badge>
                    </div>
                    <p className="font-display text-sm font-semibold text-foreground">
                      {rec.title}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-foreground-muted">
                    {rec.lastUpdated}
                  </span>
                </div>

                <p className="mt-2 leading-relaxed text-foreground-secondary">{rec.content}</p>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-2.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[11px] text-foreground-muted">
                      Source: {rec.sourceType}
                    </span>
                    {rec.associatedDocumentId && (
                      <Link
                        href={`/documents?doc=${rec.associatedDocumentId}`}
                        className="inline-flex items-center gap-1 font-medium text-accent-secondary hover:underline"
                      >
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        View evidence
                      </Link>
                    )}
                    <Link
                      href={`/profile?section=${rec.profileSection}`}
                      className="font-medium text-foreground-secondary hover:text-foreground hover:underline"
                    >
                      Open in Profile
                    </Link>
                  </div>

                  <div className="flex items-center gap-1">
                    {(rec.confirmationStatus === "Awaiting confirmation" ||
                      rec.confirmationStatus === "Extracted") && (
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() => onConfirmRecord(rec.id)}
                      >
                        <CheckCircle2 className="h-3 w-3 text-status-success" />
                        Confirm
                      </Button>
                    )}
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Edit ${rec.title}`}
                      onClick={() => onEditRecord(rec)}
                      className="h-7 w-7"
                    >
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      aria-label={`Remove ${rec.title}`}
                      onClick={() => onDeleteRecord(rec.id)}
                      className="h-7 w-7 text-status-error"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
