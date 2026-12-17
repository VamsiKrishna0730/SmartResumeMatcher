import { Bell } from "lucide-react";

import { cn } from "@/lib/utils";

interface NotificationIndicatorProps {
  count?: number;
  onClick?: () => void;
  className?: string;
}

export function NotificationIndicator({
  count = 0,
  onClick,
  className,
}: NotificationIndicatorProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={count > 0 ? `Notifications (${count} unread)` : "Notifications"}
      className={cn(
        "relative inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-card text-foreground-secondary transition-colors duration-fast hover:border-active hover:text-foreground",
        className
      )}
    >
      <Bell className="h-4 w-4" aria-hidden="true" />
      {count > 0 && (
        <span className="absolute -right-1 -top-1 inline-flex min-w-[18px] items-center justify-center rounded-full bg-accent-primary px-1 text-[10px] font-semibold tabular-nums text-accent-foreground">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </button>
  );
}
