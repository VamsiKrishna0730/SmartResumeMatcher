"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Cpu } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";
import type { CareerMemoryNode, CareerMemorySnapshot } from "@/lib/dashboard/types";

interface CareerMemoryWidgetProps {
  memory: CareerMemorySnapshot;
}

const NODE_COORDS: Record<CareerMemoryNode["id"], { x: number; y: number }> = {
  skills: { x: 52, y: 34 },
  education: { x: 248, y: 34 },
  experience: { x: 34, y: 95 },
  projects: { x: 266, y: 95 },
  certifications: { x: 64, y: 154 },
  documents: { x: 236, y: 154 },
};

export function CareerMemoryWidget({ memory }: CareerMemoryWidgetProps) {
  const [viewMode, setViewMode] = React.useState<"graph" | "list">("graph");
  const [activeNodeId, setActiveNodeId] = React.useState<CareerMemoryNode["id"]>("skills");

  const activeNode = memory.nodes.find((n) => n.id === activeNodeId) ?? memory.nodes[0];

  return (
    <Card className="p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Cpu className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
            <h3 className="font-display text-base font-semibold text-foreground">Career Memory</h3>
          </div>
          <p className="text-xs text-foreground-muted">{memory.lastSynced}</p>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-border bg-secondary p-0.5">
          <button
            type="button"
            onClick={() => setViewMode("graph")}
            className={`rounded px-2 py-1 text-[11px] font-medium ${
              viewMode === "graph"
                ? "bg-card text-foreground shadow-card"
                : "text-foreground-muted hover:text-foreground"
            }`}
          >
            Graph
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            className={`rounded px-2 py-1 text-[11px] font-medium ${
              viewMode === "list"
                ? "bg-card text-foreground shadow-card"
                : "text-foreground-muted hover:text-foreground"
            }`}
          >
            List
          </button>
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 text-xs">
        <Badge
          variant={
            memory.syncState === "Synced"
              ? "success"
              : memory.syncState === "Pending Review"
                ? "warning"
                : "neutral"
          }
        >
          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
          {memory.syncState}
        </Badge>
        <span className="font-mono text-xs tabular-nums text-foreground">
          {memory.completeness}% Memory
        </span>
      </div>

      <ProgressBar value={memory.completeness} className="mt-2" />

      {viewMode === "graph" ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-lg border border-border bg-secondary p-3">
            <svg
              viewBox="0 0 300 186"
              className="w-full"
              role="img"
              aria-label="Interactive Career Memory knowledge graph connecting MINI Core to verified candidate categories"
            >
              {memory.nodes.map((node) => {
                const pos = NODE_COORDS[node.id];
                const isSelected = node.id === activeNodeId;
                return (
                  <line
                    key={`line-${node.id}`}
                    x1="150"
                    y1="95"
                    x2={pos.x}
                    y2={pos.y}
                    stroke={isSelected ? "var(--accent-cyan)" : "var(--border-active)"}
                    strokeOpacity={isSelected ? 0.95 : 0.45}
                    strokeWidth={isSelected ? 1.75 : 1.1}
                  />
                );
              })}

              <circle
                cx="150"
                cy="95"
                r="24"
                fill="var(--bg-card)"
                stroke="var(--accent-secondary)"
                strokeWidth="2"
              />
              <text
                x="150"
                y="93"
                textAnchor="middle"
                fill="var(--text-primary)"
                fontSize="9"
                fontWeight="700"
              >
                MINI
              </text>
              <text x="150" y="104" textAnchor="middle" fill="var(--accent-cyan)" fontSize="8">
                CORE
              </text>

              {memory.nodes.map((node) => {
                const pos = NODE_COORDS[node.id];
                const isSelected = node.id === activeNodeId;
                return (
                  <g
                    key={node.id}
                    role="button"
                    tabIndex={0}
                    aria-label={`${node.label}: ${node.count}`}
                    onClick={() => setActiveNodeId(node.id)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setActiveNodeId(node.id);
                      }
                    }}
                    className="cursor-pointer focus:outline-none"
                  >
                    <rect
                      x={pos.x - 42}
                      y={pos.y - 14}
                      width="84"
                      height="28"
                      rx="8"
                      fill={isSelected ? "var(--bg-elevated)" : "var(--bg-card)"}
                      stroke={isSelected ? "var(--accent-cyan)" : "var(--border-subtle)"}
                      strokeWidth={isSelected ? 1.5 : 1}
                    />
                    <text
                      x={pos.x}
                      y={pos.y + 3}
                      textAnchor="middle"
                      fill="var(--text-primary)"
                      fontSize="9.5"
                      fontWeight={isSelected ? "600" : "500"}
                    >
                      {node.label} ({node.count})
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {activeNode && (
            <div className="rounded-md border border-border bg-secondary px-3 py-2 text-xs">
              <p className="font-medium text-foreground">
                {activeNode.label}:{" "}
                <span className="font-mono tabular-nums text-accent-secondary">
                  {activeNode.count}
                </span>
              </p>
              <p className="text-foreground-secondary">{activeNode.summary}</p>
            </div>
          )}
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-border rounded-lg border border-border bg-secondary">
          {memory.nodes.map((node) => (
            <li key={node.id} className="flex items-center justify-between px-3 py-2.5 text-xs">
              <div>
                <p className="font-medium text-foreground">{node.label}</p>
                <p className="text-[11px] text-foreground-muted">{node.summary}</p>
              </div>
              <span className="font-mono text-sm font-semibold tabular-nums text-foreground">
                {node.count}
              </span>
            </li>
          ))}
        </ul>
      )}

      <Link
        href="/memory"
        className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded-md border border-border bg-secondary py-2 text-xs font-medium text-foreground transition-colors hover:border-active hover:bg-elevated"
      >
        View Career Memory
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </Card>
  );
}
