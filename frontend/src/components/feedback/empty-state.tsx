import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  className?: string;
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  className,
}: EmptyStateProps) {
  return (
    <Card
      className={cn("flex flex-col items-center justify-center px-6 py-10 text-center", className)}
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-elevated text-accent-secondary">
        <Icon className="h-5 w-5" aria-hidden="true" />
      </div>
      <h4 className="font-display text-sm font-semibold text-foreground">{title}</h4>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-foreground-secondary">
        {description}
      </p>
      {actionLabel && onAction && (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      )}
    </Card>
  );
}
