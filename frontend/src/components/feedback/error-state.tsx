import { AlertTriangle, RotateCcw } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface ErrorStateProps {
  title?: string;
  message: string;
  code?: string;
  onRetry?: () => void;
  className?: string;
}

export function ErrorState({
  title = "Unable to load resource",
  message,
  code,
  onRetry,
  className,
}: ErrorStateProps) {
  return (
    <Card
      role="alert"
      className={cn(
        "flex flex-col items-start justify-between gap-4 border-status-error/35 p-5 sm:flex-row sm:items-center",
        className
      )}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-status-error/10 text-status-error">
          <AlertTriangle className="h-4 w-4" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h4 className="font-display text-sm font-semibold text-foreground">{title}</h4>
            {code && (
              <span className="rounded bg-elevated px-1.5 py-0.5 font-mono text-[11px] text-foreground-muted">
                {code}
              </span>
            )}
          </div>
          <p className="text-xs text-foreground-secondary">{message}</p>
        </div>
      </div>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="shrink-0">
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </Button>
      )}
    </Card>
  );
}
