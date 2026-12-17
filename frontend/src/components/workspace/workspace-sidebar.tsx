"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, LogOut, X } from "lucide-react";

import { MiniLogo } from "@/components/brand/mini-logo";
import { Avatar } from "@/components/ui/avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { useToast } from "@/components/ui/toast";
import { WORKSPACE_NAV_GROUPS } from "@/components/workspace/navigation-config";
import type { CandidateProfileSummary } from "@/lib/dashboard/types";
import { cn } from "@/lib/utils";

interface WorkspaceSidebarProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  unreadCount: number;
  candidate: CandidateProfileSummary;
}

export function WorkspaceSidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  unreadCount,
  candidate,
}: WorkspaceSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { notify } = useToast();

  React.useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseMobile();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const handleLogout = () => {
    notify({
      tone: "info",
      title: "Preview session closed",
      description: "Redirecting to login interface.",
    });
    onCloseMobile();
    router.push("/login");
  };

  const renderNavContent = (isCollapsed: boolean, isMobileDrawer: boolean) => (
    <div className="flex h-full flex-col text-sidebar-foreground">
      <div
        className={cn(
          "flex h-16 shrink-0 items-center border-b border-sidebar-border px-4",
          isCollapsed ? "justify-center" : "justify-between"
        )}
      >
        <Link href="/dashboard" onClick={isMobileDrawer ? onCloseMobile : undefined}>
          <MiniLogo surface="sidebar" variant={isCollapsed ? "compact" : "full"} />
        </Link>

        {isMobileDrawer ? (
          <button
            type="button"
            aria-label="Close navigation drawer"
            onClick={onCloseMobile}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          !isCollapsed && (
            <button
              type="button"
              aria-label="Collapse sidebar"
              onClick={onToggleCollapse}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-sidebar-border text-sidebar-muted transition-colors hover:border-sidebar-foreground/40 hover:text-sidebar-foreground"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )
        )}
      </div>

      {isCollapsed && !isMobileDrawer && (
        <div className="flex justify-center border-b border-sidebar-border py-2">
          <button
            type="button"
            aria-label="Expand sidebar"
            onClick={onToggleCollapse}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-sidebar-border text-sidebar-muted transition-colors hover:border-sidebar-foreground/40 hover:text-sidebar-foreground"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      )}

      <nav aria-label="Workspace navigation" className="flex-1 space-y-5 overflow-y-auto px-3 py-4">
        {WORKSPACE_NAV_GROUPS.map((group) => (
          <div key={group.title} className="space-y-1">
            {!isCollapsed && (
              <p className="px-2.5 pb-1 font-mono text-[10px] font-semibold uppercase tracking-wider text-sidebar-muted">
                {group.title}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive =
                  pathname === item.href ||
                  (item.href !== "/dashboard" && pathname.startsWith(`${item.href}/`));
                const badgeCount = item.badgeKey === "notifications" ? unreadCount : 0;

                const linkElement = (
                  <Link
                    href={item.href}
                    onClick={isMobileDrawer ? onCloseMobile : undefined}
                    aria-current={isActive ? "page" : undefined}
                    className={cn(
                      "group relative flex min-h-[38px] items-center gap-3 rounded-[10px] px-2.5 py-2 text-sm font-medium transition-colors duration-fast",
                      isCollapsed ? "justify-center px-0" : "justify-between",
                      isActive
                        ? "bg-sidebar-active text-sidebar-foreground"
                        : "text-sidebar-muted hover:bg-sidebar-hover hover:text-sidebar-foreground"
                    )}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon
                        className={cn(
                          "h-4 w-4 shrink-0",
                          isActive
                            ? "text-sidebar-foreground"
                            : "text-sidebar-muted group-hover:text-sidebar-foreground"
                        )}
                        aria-hidden="true"
                      />
                      {!isCollapsed && <span>{item.label}</span>}
                    </span>

                    {!isCollapsed && badgeCount > 0 && (
                      <span className="inline-flex min-w-[20px] items-center justify-center rounded-full bg-accent-primary px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-accent-foreground">
                        {badgeCount}
                      </span>
                    )}

                    {isCollapsed && badgeCount > 0 && (
                      <span
                        aria-label={`${badgeCount} unread notifications`}
                        className="absolute right-2 top-2 h-2 w-2 rounded-full bg-accent-primary"
                      />
                    )}
                  </Link>
                );

                return (
                  <li key={item.href}>
                    {isCollapsed && !isMobileDrawer ? (
                      <Tooltip>
                        <TooltipTrigger asChild>{linkElement}</TooltipTrigger>
                        <TooltipContent side="right">{item.label}</TooltipContent>
                      </Tooltip>
                    ) : (
                      linkElement
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}

        <div className="border-t border-sidebar-border pt-3">
          {isCollapsed && !isMobileDrawer ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Logout"
                  className="flex h-10 w-full items-center justify-center rounded-md text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="right">Logout</TooltipContent>
            </Tooltip>
          ) : (
            <button
              type="button"
              onClick={handleLogout}
              className="flex min-h-[38px] w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-sidebar-foreground"
            >
              <LogOut className="h-4 w-4 text-sidebar-muted" aria-hidden="true" />
              <span>Logout</span>
            </button>
          )}
        </div>
      </nav>

      <div className="shrink-0 border-t border-sidebar-border p-3">
        <Link
          href="/profile"
          onClick={isMobileDrawer ? onCloseMobile : undefined}
          className={cn(
            "flex items-center gap-3 rounded-md p-2 transition-colors hover:bg-sidebar-hover",
            isCollapsed && "justify-center p-1.5"
          )}
        >
          <Avatar initials={candidate.initials} alt={candidate.fullName} size="sm" />
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-sidebar-foreground">
                {candidate.fullName}
              </p>
              <p className="truncate text-[11px] text-sidebar-muted">{candidate.headline}</p>
            </div>
          )}
        </Link>
      </div>
    </div>
  );

  return (
    <>
      <aside
        aria-label="Desktop sidebar"
        className={cn(
          "hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-[width] duration-normal ease-out lg:block",
          collapsed ? "w-[72px]" : "w-[252px]"
        )}
      >
        <div className="sticky top-0 h-screen">{renderNavContent(collapsed, false)}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-drawer lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full w-[272px] border-r border-sidebar-border bg-sidebar shadow-elevated">
            {renderNavContent(false, true)}
          </aside>
        </div>
      )}
    </>
  );
}
