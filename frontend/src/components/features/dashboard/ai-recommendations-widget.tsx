"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  Cpu,
  FileCheck2,
  FolderPlus,
  Sparkles,
  UserCheck,
  X,
} from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { AiRecommendationItem } from "@/lib/dashboard/types";

interface AiRecommendationsWidgetProps {
  recommendations: AiRecommendationItem[];
  onDismiss: (id: string) => void;
}

const CATEGORY_ICON = {
  profile: UserCheck,
  document: FileCheck2,
  jobs: Briefcase,
  memory: Cpu,
  projects: FolderPlus,
} as const;

export function AiRecommendationsWidget({
  recommendations,
  onDismiss,
}: AiRecommendationsWidgetProps) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-2 pb-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
          <h3 className="font-display text-base font-semibold text-foreground">
            MINI Recommendations
          </h3>
        </div>
        <Badge variant="neutral" className="font-mono text-[10px]">
          Illustrative
        </Badge>
      </div>

      {recommendations.length === 0 ? (
        <EmptyState
          icon={Sparkles}
          title="All caught up"
          description="Contextual suggestions will appear here once Career Memory updates or new matches arrive."
        />
      ) : (
        <ul className="space-y-2.5">
          {recommendations.map((item) => {
            const Icon = CATEGORY_ICON[item.category];
            return (
              <li
                key={item.id}
                className="rounded-lg border border-border bg-secondary/70 p-3.5 transition-colors hover:border-active"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
                      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-foreground">{item.title}</p>
                      <p className="text-[11px] leading-relaxed text-foreground-secondary">
                        {item.description}
                      </p>
                      <Link
                        href={item.actionHref}
                        className="inline-flex items-center gap-1 pt-0.5 text-[11px] font-medium text-accent-secondary hover:underline"
                      >
                        {item.actionLabel}
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label={`Dismiss ${item.title}`}
                    onClick={() => onDismiss(item.id)}
                    className="rounded p-1 text-foreground-muted hover:bg-elevated hover:text-foreground"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
