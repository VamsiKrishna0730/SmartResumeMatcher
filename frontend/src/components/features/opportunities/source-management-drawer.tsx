"use client";

import * as React from "react";
import { AlertCircle, Radio, RefreshCw, ShieldAlert, X } from "lucide-react";

import { useOpportunitySession } from "@/components/features/opportunities/opportunity-session-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { JobSourceConnectionStatus } from "@/lib/opportunities/types";

interface SourceManagementDrawerProps {
  open: boolean;
  onClose: () => void;
}

function getSourceBadgeVariant(
  status: JobSourceConnectionStatus
): "success" | "warning" | "error" | "info" | "neutral" {
  switch (status) {
    case "Connected":
      return "success";
    case "Synchronizing":
      return "info";
    case "Authorization required":
    case "Rate limited":
    case "Integration pending":
      return "warning";
    case "Unavailable":
      return "error";
    default:
      return "neutral";
  }
}

export function SourceManagementDrawer({ open, onClose }: SourceManagementDrawerProps) {
  const { bundle, toggleSourceEnabled } = useOpportunitySession();

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || !bundle) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm">
      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Connected job sources management"
        className="flex h-full w-full max-w-xl flex-col border-l border-border bg-card shadow-modal"
      >
        <div className="flex items-start justify-between gap-3 border-b border-border p-5">
          <div>
            <div className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-foreground">
                Job Source Management
              </h2>
            </div>
            <p className="mt-1 text-xs text-foreground-secondary">
              Authorized feed interfaces use illustrative development fixtures. No live external
              scraping or OAuth polling runs in this milestone.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close source management"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-5">
          <div className="flex items-center gap-2 rounded-lg border border-border bg-secondary p-3 text-xs text-foreground-secondary">
            <ShieldAlert className="h-4 w-4 shrink-0 text-accent-secondary" aria-hidden="true" />
            <span>
              External connections remain inactive until authorized backend connectors are
              configured.
            </span>
          </div>

          {bundle.sources.map((source) => (
            <div
              key={source.id}
              className="rounded-lg border border-border bg-secondary/75 p-4 text-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display text-sm font-semibold text-foreground">
                      {source.name}
                    </span>
                    <Badge variant="neutral">{source.platform}</Badge>
                    <Badge variant={getSourceBadgeVariant(source.status)}>{source.status}</Badge>
                  </div>
                  <p className="text-[11px] text-foreground-muted">
                    <RefreshCw className="mr-1 inline h-3 w-3" aria-hidden="true" />
                    Last sync: {source.lastSynced} • {source.availableCount} fixture posting(s)
                  </p>
                </div>

                <Button
                  type="button"
                  size="sm"
                  variant={source.enabled ? "secondary" : "outline"}
                  disabled={bundle.connectionState !== "online"}
                  onClick={() => toggleSourceEnabled(source.id)}
                >
                  {source.enabled ? "Enabled" : "Disabled"}
                </Button>
              </div>

              {source.errorMessage && (
                <p className="mt-2.5 flex items-start gap-1.5 rounded border border-border bg-card/80 px-2.5 py-2 text-[11px] text-foreground-secondary">
                  <AlertCircle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-status-warning"
                    aria-hidden="true"
                  />
                  <span>{source.errorMessage}</span>
                </p>
              )}
            </div>
          ))}
        </div>

        <div className="flex items-center justify-end border-t border-border p-4">
          <Button type="button" size="sm" variant="outline" onClick={onClose}>
            Done
          </Button>
        </div>
      </aside>
    </div>
  );
}
