"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, HelpCircle, LogOut, Menu, Plus, Search, Settings, User } from "lucide-react";

import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { NotificationIndicator } from "@/components/ui/notification-indicator";
import { useToast } from "@/components/ui/toast";
import type { CandidateProfileSummary, DashboardScenarioId } from "@/lib/dashboard/types";

interface WorkspaceTopbarProps {
  pageTitle: string;
  breadcrumbGroup?: string;
  onOpenMobileNav: () => void;
  onOpenCommandPalette: () => void;
  onOpenNotifications: () => void;
  unreadCount: number;
  candidate: CandidateProfileSummary;
  isDevPreview?: boolean;
  scenario?: DashboardScenarioId;
  onScenarioChange?: (scenario: DashboardScenarioId) => void;
}

const SCENARIO_LABELS: Record<DashboardScenarioId, string> = {
  active: "Active Candidate",
  "new-candidate": "New Empty Profile",
  "incomplete-profile": "Incomplete Profile",
  "pending-validation": "Pending ATS Gate",
  offline: "Offline State",
  "api-error": "API Unavailable",
};

export function WorkspaceTopbar({
  pageTitle,
  breadcrumbGroup = "Overview",
  onOpenMobileNav,
  onOpenCommandPalette,
  onOpenNotifications,
  unreadCount,
  candidate,
  isDevPreview = false,
  scenario = "active",
  onScenarioChange,
}: WorkspaceTopbarProps) {
  const router = useRouter();
  const { notify } = useToast();

  return (
    <header className="sticky top-0 z-sticky border-b border-border bg-topbar backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <div className="flex min-w-0 shrink-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            aria-label="Open navigation menu"
            onClick={onOpenMobileNav}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border bg-card text-foreground hover:border-active lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="shrink-0">
            <p className="hidden whitespace-nowrap font-mono text-[11px] text-foreground-muted sm:block">
              {breadcrumbGroup} / {pageTitle}
            </p>
            <h1 className="whitespace-nowrap font-display text-base font-semibold tracking-tight text-foreground sm:text-xl">
              {pageTitle}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Open global search and command palette"
            className="hidden h-9 w-44 items-center justify-between rounded-md border border-border bg-card px-3 text-xs text-foreground-muted transition-colors hover:border-active hover:text-foreground xl:inline-flex 2xl:w-64"
          >
            <span className="flex items-center gap-2 truncate">
              <Search className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span className="truncate">Search jobs, memory...</span>
            </span>
            <kbd className="shrink-0 whitespace-nowrap rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-[10px]">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label="Search workspace"
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-border bg-card text-foreground-secondary hover:border-active hover:text-foreground xl:hidden"
          >
            <Search className="h-4 w-4" />
          </button>

          {isDevPreview && onScenarioChange && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="hidden gap-1.5 xl:inline-flex">
                  <Badge variant="accent" className="px-1.5 py-0 text-[10px]">
                    Fixture
                  </Badge>
                  <span className="hidden text-xs 2xl:inline">{SCENARIO_LABELS[scenario]}</span>
                  <ChevronDown className="h-3.5 w-3.5 text-foreground-muted" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                {(Object.keys(SCENARIO_LABELS) as DashboardScenarioId[]).map((key) => (
                  <DropdownMenuItem
                    key={key}
                    onClick={() => onScenarioChange(key)}
                    className={scenario === key ? "bg-accent-soft text-foreground" : ""}
                  >
                    {SCENARIO_LABELS[key]}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="secondary" size="sm" className="hidden gap-1.5 lg:inline-flex">
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden 2xl:inline">Quick Action</span>
                <span className="2xl:hidden">New</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuItem asChild>
                <Link href="/onboarding">Complete Profile Onboarding</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/documents">Upload Document</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/jobs">Discover Jobs</Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/memory">Inspect Career Memory</Link>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <NotificationIndicator count={unreadCount} onClick={onOpenNotifications} />

          <ThemeSwitcher compactLabel />

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                type="button"
                aria-label="Open candidate profile menu"
                className="inline-flex items-center gap-2 rounded-full p-0.5 transition-opacity hover:opacity-90"
              >
                <Avatar initials={candidate.initials} alt={candidate.fullName} size="md" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <div className="px-2.5 py-2">
                <p className="text-xs font-semibold text-foreground">{candidate.fullName}</p>
                <p className="text-[11px] text-foreground-muted">{candidate.headline}</p>
              </div>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/profile" className="flex items-center gap-2">
                  <User className="h-3.5 w-3.5" />
                  My Profile
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/settings" className="flex items-center gap-2">
                  <Settings className="h-3.5 w-3.5" />
                  Settings
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/help" className="flex items-center gap-2">
                  <HelpCircle className="h-3.5 w-3.5" />
                  Help and Support
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => {
                  notify({
                    tone: "info",
                    title: "Preview session closed",
                    description: "Redirecting to login interface.",
                  });
                  router.push("/login");
                }}
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  );
}
