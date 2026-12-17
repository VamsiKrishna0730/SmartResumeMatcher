import type { LucideIcon } from "lucide-react";

import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle: string;
  icon: LucideIcon;
  accessory?: React.ReactNode;
  className?: string;
}

export function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accessory,
  className,
}: MetricCardProps) {
  return (
    <Card className={cn("p-5 hover:border-active", className)}>
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-medium text-foreground-muted">{title}</p>
          <p className="font-display text-2xl font-bold tracking-tight tabular-nums text-foreground">
            {value}
          </p>
        </div>
        {accessory ?? (
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
            <Icon className="h-4 w-4" aria-hidden="true" />
          </div>
        )}
      </div>
      <p className="mt-3 text-xs text-foreground-secondary">{subtitle}</p>
    </Card>
  );
}
