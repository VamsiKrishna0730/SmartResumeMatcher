"use client";

import * as React from "react";

import { useOptionalSystemSession } from "@/components/features/system/system-session-context";
import { CommandPalette } from "@/components/workspace/command-palette";
import { MiniFloatingAssistant } from "@/components/workspace/mini-floating-assistant";
import { NotificationDrawer } from "@/components/workspace/notification-drawer";
import { WorkspaceSidebar } from "@/components/workspace/workspace-sidebar";
import { WorkspaceTopbar } from "@/components/workspace/workspace-topbar";
import type {
  CandidateProfileSummary,
  DashboardScenarioId,
  JobOpportunity,
  NotificationItem,
  ResumeOverviewItem,
} from "@/lib/dashboard/types";

interface WorkspaceShellProps {
  pageTitle: string;
  breadcrumbGroup?: string;
  candidate: CandidateProfileSummary;
  jobs?: JobOpportunity[];
  resumes?: ResumeOverviewItem[];
  notifications?: NotificationItem[];
  onMarkAllNotificationsRead?: () => void;
  onToggleNotificationRead?: (id: string) => void;
  onSelectJobFromPalette?: (job: JobOpportunity) => void;
  isDevPreview?: boolean;
  scenario?: DashboardScenarioId;
  onScenarioChange?: (scenario: DashboardScenarioId) => void;
  apiAvailable?: boolean;
  externalOverlayOpen?: boolean;
  hideFloatingAssistant?: boolean;
  children: React.ReactNode;
}

export function WorkspaceShell({
  pageTitle,
  breadcrumbGroup = "Overview",
  candidate,
  jobs = [],
  resumes = [],
  notifications = [],
  onMarkAllNotificationsRead,
  onToggleNotificationRead,
  onSelectJobFromPalette,
  isDevPreview = false,
  scenario = "active",
  onScenarioChange,
  apiAvailable = true,
  externalOverlayOpen = false,
  hideFloatingAssistant = false,
  children,
}: WorkspaceShellProps) {
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(false);
  const [mobileNavOpen, setMobileNavOpen] = React.useState(false);
  const [commandOpen, setCommandOpen] = React.useState(false);
  const [notificationsOpen, setNotificationsOpen] = React.useState(false);
  const sysSession = useOptionalSystemSession();

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const effectiveNotifications = React.useMemo(() => {
    if (!sysSession?.bundle || notifications.length === 0) {
      return notifications;
    }
    const sysMapped = sysSession.toShellNotifications();
    const sysIds = new Set(sysMapped.map((n) => n.id));
    const extras = notifications.filter(
      (n) => n.id.startsWith("notif-accept-") && !sysIds.has(n.id)
    );
    return [...extras, ...sysMapped];
  }, [sysSession, notifications]);

  const unreadCount = effectiveNotifications.filter((item) => !item.read).length;

  const handleMarkAll = () => {
    sysSession?.markAllNotificationsRead();
    onMarkAllNotificationsRead?.();
  };

  const handleToggleRead = (id: string) => {
    const target = effectiveNotifications.find((n) => n.id === id);
    if (target) sysSession?.markNotificationRead(id, !target.read);
    onToggleNotificationRead?.(id);
  };

  return (
    <div className="flex min-h-screen bg-canvas text-foreground">
      <WorkspaceSidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        unreadCount={unreadCount}
        candidate={candidate}
      />

      <div className="flex min-w-0 flex-1 flex-col overflow-x-clip">
        <WorkspaceTopbar
          pageTitle={pageTitle}
          breadcrumbGroup={breadcrumbGroup}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onOpenCommandPalette={() => setCommandOpen(true)}
          onOpenNotifications={() => setNotificationsOpen(true)}
          unreadCount={unreadCount}
          candidate={candidate}
          isDevPreview={isDevPreview}
          scenario={scenario}
          onScenarioChange={onScenarioChange}
        />

        <main className="mx-auto w-full max-w-[1600px] flex-1 p-6 pb-20 lg:p-8 lg:pb-20">
          {children}
        </main>
      </div>

      <CommandPalette
        open={commandOpen}
        onOpenChange={setCommandOpen}
        jobs={jobs}
        resumes={resumes}
        onSelectJob={(job) => onSelectJobFromPalette?.(job)}
      />

      <NotificationDrawer
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        notifications={effectiveNotifications}
        onMarkAllRead={handleMarkAll}
        onToggleRead={handleToggleRead}
      />

      <MiniFloatingAssistant
        apiAvailable={apiAvailable}
        hidden={
          hideFloatingAssistant ||
          externalOverlayOpen ||
          notificationsOpen ||
          commandOpen ||
          mobileNavOpen
        }
      />
    </div>
  );
}
