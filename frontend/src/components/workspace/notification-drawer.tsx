"use client";

import * as React from "react";
import Link from "next/link";
import {
  Bell,
  Briefcase,
  CheckCheck,
  FileCheck2,
  FileText,
  FolderOpen,
  UserCheck,
  X,
} from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import type { NotificationCategory, NotificationItem } from "@/lib/dashboard/types";

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onToggleRead: (id: string) => void;
}

const CATEGORY_ICON: Record<NotificationCategory, typeof Bell> = {
  job: Briefcase,
  profile: UserCheck,
  document: FolderOpen,
  resume: FileText,
  ats: FileCheck2,
  application: Bell,
};

export function NotificationDrawer({
  open,
  onClose,
  notifications,
  onMarkAllRead,
  onToggleRead,
}: NotificationDrawerProps) {
  const [filter, setFilter] = React.useState<"all" | "unread" | "job" | "ats">("all");

  React.useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const filtered = notifications.filter((item) => {
    if (filter === "unread") return !item.read;
    if (filter === "job") return item.category === "job";
    if (filter === "ats") return item.category === "ats" || item.category === "resume";
    return true;
  });

  const unreadCount = notifications.filter((item) => !item.read).length;

  return (
    <div
      className="fixed inset-0 z-modal flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Notification Center"
    >
      <div
        className="fixed inset-0 bg-black/55 backdrop-blur-[2px]"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-elevated">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Bell className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
            <h2 className="font-display text-base font-semibold text-foreground">Notifications</h2>
            {unreadCount > 0 && <Badge variant="accent">{unreadCount} unread</Badge>}
          </div>
          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={unreadCount === 0}
              onClick={onMarkAllRead}
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Mark all read
            </Button>
            <button
              type="button"
              aria-label="Close notifications"
              onClick={onClose}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 border-b border-border px-5 py-2.5">
          {(
            [
              { id: "all", label: "All" },
              { id: "unread", label: "Unread" },
              { id: "job", label: "Matches" },
              { id: "ats", label: "ATS & Resumes" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                filter === tab.id
                  ? "bg-accent-primary text-accent-foreground"
                  : "bg-secondary text-foreground-secondary hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex-1 space-y-2.5 overflow-y-auto p-5">
          {filtered.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No notifications in this view"
              description="Job match alerts, document verification prompts, and ATS validation updates will appear here."
            />
          ) : (
            filtered.map((item) => {
              const Icon = CATEGORY_ICON[item.category];
              return (
                <div
                  key={item.id}
                  className={`rounded-lg border p-3.5 transition-colors ${
                    item.read ? "border-border bg-secondary/60" : "border-active bg-elevated/80"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-semibold text-foreground">{item.title}</p>
                          {!item.read && (
                            <span
                              aria-label="Unread"
                              className="h-2 w-2 rounded-full bg-accent-cyan"
                            />
                          )}
                        </div>
                        <p className="text-xs leading-relaxed text-foreground-secondary">
                          {item.message}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] text-foreground-muted">
                      {item.relativeTime}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center justify-between gap-2 pl-10">
                    {item.actionLabel && item.actionHref ? (
                      <Link
                        href={item.actionHref}
                        onClick={onClose}
                        className="text-xs font-medium text-accent-secondary hover:underline"
                      >
                        {item.actionLabel}
                      </Link>
                    ) : (
                      <span />
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleRead(item.id)}
                      className="text-[11px] text-foreground-muted hover:text-foreground"
                    >
                      {item.read ? "Mark unread" : "Mark read"}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="border-t border-border px-5 py-3">
          <Link
            href="/notifications"
            onClick={onClose}
            className="flex h-10 w-full items-center justify-center rounded-md border border-border bg-secondary text-xs font-medium text-foreground hover:bg-elevated"
          >
            View all notifications
          </Link>
        </div>
      </aside>
    </div>
  );
}
