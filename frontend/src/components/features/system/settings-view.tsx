"use client";

import * as React from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  Accessibility,
  AlertTriangle,
  Bell,
  BookMarked,
  Briefcase,
  Check,
  Cpu,
  Database,
  FileText,
  Lock,
  Palette,
  Radio,
  Shield,
  ShieldCheck,
  User,
  Wand2,
  WifiOff,
} from "lucide-react";

import { AnswerLibraryPanel } from "@/components/features/apply-agent/answer-library-panel";
import { useApplyAgentSession } from "@/components/features/apply-agent/apply-agent-session-context";
import { useCareerSession } from "@/components/features/career/career-session-context";
import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { useSystemSession } from "@/components/features/system/system-session-context";
import { ErrorState } from "@/components/feedback/error-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import type { ApplyAgentScenarioId, ApplyAgentWorkspaceBundle } from "@/lib/apply-agent/types";
import type { CareerScenarioId, CareerWorkspaceBundle } from "@/lib/career/types";
import type { DashboardScenarioId } from "@/lib/dashboard/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import type { LayoutFocusId, ResumeTypeId } from "@/lib/studio/types";
import { CONSENT_DEFINITIONS } from "@/lib/system/consent-definitions";
import type {
  ConsentToggles,
  SettingsSectionId,
  SystemScenarioId,
  SystemWorkspaceBundle,
} from "@/lib/system/types";

const SETTINGS_SECTIONS: Array<{
  id: SettingsSectionId;
  label: string;
  icon: typeof User;
}> = [
  { id: "account", label: "Account", icon: User },
  { id: "appearance", label: "Appearance", icon: Palette },
  { id: "job-preferences", label: "Job Preferences", icon: Briefcase },
  { id: "notifications", label: "Notification Preferences", icon: Bell },
  { id: "resume-preferences", label: "Resume Preferences", icon: FileText },
  { id: "apply-agent", label: "Apply Agent", icon: Wand2 },
  { id: "answer-library", label: "Application Answer Library", icon: BookMarked },
  { id: "career-memory", label: "Career Memory", icon: Cpu },
  { id: "connected-sources", label: "Connected Sources", icon: Radio },
  { id: "privacy-consent", label: "Privacy and Consent", icon: ShieldCheck },
  { id: "security", label: "Security", icon: Shield },
  { id: "data-management", label: "Data Management", icon: Database },
  { id: "accessibility", label: "Accessibility", icon: Accessibility },
];

const THEME_CARDS = [
  {
    id: "lavender-cloud",
    label: "Lavender Cloud",
    description: "Default pearl-white canvas with navy navigation, lavender wash, and indigo CTA.",
    bg: "#f4f6fb",
    surface: "#ffffff",
    accent: "#5141ce",
  },
  {
    id: "midnight-aurora",
    label: "Midnight Aurora",
    description: "Deep midnight navy surfaces with violet/cyan ambient edge illumination.",
    bg: "#080f26",
    surface: "#111d3b",
    accent: "#b5abff",
  },
  {
    id: "obsidian-intelligence",
    label: "Obsidian Intelligence",
    description: "Restrained near-black obsidian analytics surfaces with crisp mint accents.",
    bg: "#101315",
    surface: "#1b2022",
    accent: "#61debc",
  },
] as const;

interface SettingsViewProps {
  initialSystemScenarios: Record<SystemScenarioId, SystemWorkspaceBundle>;
  initialOppScenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
  initialCareerScenarios: Record<CareerScenarioId, CareerWorkspaceBundle>;
  initialApplyScenarios?: Record<ApplyAgentScenarioId, ApplyAgentWorkspaceBundle>;
}

export function SettingsView({
  initialSystemScenarios,
  initialOppScenarios,
  initialCareerScenarios,
  initialApplyScenarios,
}: SettingsViewProps) {
  const { notify } = useToast();
  const { theme, setTheme } = useTheme();
  const {
    bundle: sysBundle,
    switchScenario,
    updateSettings,
    updateNotificationPrefs,
    toggleConsent,
    signOutOtherSessions,
    toShellNotifications,
    markNotificationRead,
    markAllNotificationsRead,
  } = useSystemSession(initialSystemScenarios);

  const oppSession = useOpportunitySession(initialOppScenarios);
  const careerSession = useCareerSession(initialCareerScenarios);
  const applySession = useApplyAgentSession(initialApplyScenarios);

  const [activeSection, setActiveSection] = React.useState<SettingsSectionId>("account");

  React.useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("section");
    if (param && SETTINGS_SECTIONS.some((sec) => sec.id === param)) {
      setActiveSection(param as SettingsSectionId);
    }
  }, []);
  const [confirmSensitive, setConfirmSensitive] = React.useState<{
    title: string;
    description: string;
    confirmLabel: string;
    onConfirm: () => void;
  } | null>(null);

  const activeSys = sysBundle ?? initialSystemScenarios.active;
  const activeOpp = oppSession.bundle ?? initialOppScenarios.active;
  const activeCareer = careerSession.bundle ?? initialCareerScenarios.active;
  const isOffline = activeSys.connectionState !== "online";

  const conflictCount = activeCareer.conflicts.filter((c) => c.resolution === "unresolved").length;

  const handleToggleConsent = (key: keyof ConsentToggles, nextValue: boolean) => {
    if (!nextValue && (key === "careerProcessing" || key === "externalAtsSubmission")) {
      setConfirmSensitive({
        title: "Confirm Consent Revocation",
        description:
          "Revoking this processing consent prevents future automated workflows relying on it until re-enabled.",
        confirmLabel: "Revoke Consent",
        onConfirm: () => {
          toggleConsent(key, false);
          notify({ tone: "info", title: "Consent updated in session state" });
        },
      });
      return;
    }
    toggleConsent(key, nextValue);
    notify({
      tone: "success",
      title: nextValue ? "Explicit consent granted" : "Consent revoked",
    });
  };

  const handleShellScenario = (s: DashboardScenarioId) => {
    switchScenario(s === "offline" ? "offline" : s === "api-error" ? "api-error" : "active");
  };

  return (
    <WorkspaceShell
      pageTitle="Settings"
      breadcrumbGroup="System"
      candidate={activeOpp.candidate}
      jobs={projectDashboardJobsFromBundle(activeOpp)}
      resumes={activeOpp.resumes}
      notifications={toShellNotifications()}
      onMarkAllNotificationsRead={markAllNotificationsRead}
      onToggleNotificationRead={(id) => {
        const item = activeSys.notifications.find((n) => n.id === id);
        if (item) markNotificationRead(id, !item.read);
      }}
      isDevPreview={activeSys.isIllustrativePreview}
      scenario={
        activeSys.scenario === "offline"
          ? "offline"
          : activeSys.scenario === "api-error"
            ? "api-error"
            : "active"
      }
      onScenarioChange={handleShellScenario}
      apiAvailable={activeSys.connectionState === "online"}
      externalOverlayOpen={Boolean(confirmSensitive)}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Unified Preferences</Badge>
            <span className="text-foreground-secondary">
              Non-sensitive appearance settings apply immediately. Backend credential, security, and
              deletion pipelines await integration.
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="settings-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="settings-scenario"
              value={activeSys.scenario}
              onChange={(e) => switchScenario(e.target.value as SystemScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Active Settings</option>
              <option value="offline">Offline State</option>
              <option value="api-error">Service Unavailable</option>
            </select>
          </div>
        </div>

        {isOffline && activeSys.connectionState === "offline" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-lg border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs"
          >
            <WifiOff className="h-4 w-4 text-status-warning" aria-hidden="true" />
            <span>Offline mode active — account &amp; source modifications are read-only.</span>
          </div>
        )}

        {activeSys.connectionState === "api-error" ? (
          <ErrorState
            title="Settings service unavailable"
            code="settings_unavailable"
            message="Unable to load candidate preferences right now."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* LEFT SECTION NAV */}
            <aside className="lg:col-span-3">
              <Card className="p-3">
                <nav
                  aria-label="Settings sections"
                  className="flex flex-row gap-1 overflow-x-auto lg:flex-col"
                >
                  {SETTINGS_SECTIONS.map((sec) => {
                    const Icon = sec.icon;
                    const active = activeSection === sec.id;
                    return (
                      <button
                        key={sec.id}
                        type="button"
                        onClick={() => setActiveSection(sec.id)}
                        className={`flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-medium transition-colors ${
                          active
                            ? "bg-accent-soft text-accent-secondary"
                            : "text-foreground-secondary hover:bg-elevated hover:text-foreground"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{sec.label}</span>
                      </button>
                    );
                  })}
                </nav>
              </Card>
            </aside>

            {/* MAIN SETTINGS CONTENT */}
            <div className="space-y-6 lg:col-span-9">
              {activeSection === "account" && (
                <Card className="p-6 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-foreground">
                        Account Settings
                      </h2>
                      <p className="text-foreground-secondary">
                        Synchronized directly with My Profile to prevent conflicting duplicate
                        records.
                      </p>
                    </div>
                    <Link
                      href="/profile"
                      className="font-semibold text-accent-secondary hover:underline"
                    >
                      Edit Full Identity in My Profile →
                    </Link>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-border bg-secondary p-3.5">
                      <p className="text-[11px] text-foreground-muted">Full Name</p>
                      <p className="mt-0.5 font-semibold text-foreground">
                        {activeCareer.profile.personal.firstName}{" "}
                        {activeCareer.profile.personal.lastName}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-secondary p-3.5">
                      <p className="text-[11px] text-foreground-muted">Username</p>
                      <p className="mt-0.5 font-mono text-foreground">
                        {`${activeCareer.profile.personal.firstName}${activeCareer.profile.personal.lastName}`.toLowerCase() ||
                          "candidate"}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-secondary p-3.5">
                      <p className="text-[11px] text-foreground-muted">Email Address</p>
                      <p className="mt-0.5 text-foreground">
                        {activeCareer.profile.personal.email}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-secondary p-3.5">
                      <p className="text-[11px] text-foreground-muted">Phone &amp; Country</p>
                      <p className="mt-0.5 text-foreground">
                        {activeCareer.profile.personal.phone || "Not set"} •{" "}
                        {activeCareer.profile.personal.country}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="acc-lang" className="block font-medium text-foreground">
                        Preferred Interface Language
                      </label>
                      <select
                        id="acc-lang"
                        value={activeSys.settings.preferredLanguage}
                        disabled={isOffline}
                        onChange={(e) =>
                          updateSettings((s) => ({ ...s, preferredLanguage: e.target.value }))
                        }
                        className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                      >
                        <option value="English">English</option>
                        <option value="English (UK)">English (UK)</option>
                      </select>
                    </div>
                    <div className="space-y-1.5">
                      <label htmlFor="acc-tz" className="block font-medium text-foreground">
                        Time Zone
                      </label>
                      <select
                        id="acc-tz"
                        value={activeSys.settings.timezone}
                        disabled={isOffline}
                        onChange={(e) =>
                          updateSettings((s) => ({ ...s, timezone: e.target.value }))
                        }
                        className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                      >
                        <option value="Asia/Kolkata (UTC+05:30)">Asia/Kolkata (UTC+05:30)</option>
                        <option value="UTC">UTC</option>
                        <option value="America/New_York (UTC-05:00)">
                          America/New_York (UTC-05:00)
                        </option>
                      </select>
                    </div>
                  </div>
                </Card>
              )}

              {activeSection === "appearance" && (
                <Card className="p-6 text-xs">
                  <div className="border-b border-border pb-4">
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Appearance Settings
                    </h2>
                    <p className="text-foreground-secondary">
                      Only non-sensitive theme and layout density preferences persist locally.
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-3">
                    {THEME_CARDS.map((card) => {
                      const active = theme === card.id;
                      return (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() => {
                            setTheme(card.id);
                            notify({ tone: "success", title: `Theme switched to ${card.label}` });
                          }}
                          className={`rounded-xl border p-4 text-left transition-colors ${
                            active
                              ? "border-active bg-elevated"
                              : "border-border bg-secondary/75 hover:border-active/60"
                          }`}
                        >
                          <div
                            className="mb-3 flex h-16 items-end justify-between rounded-lg border border-border p-2.5"
                            style={{ backgroundColor: card.bg }}
                          >
                            <div
                              className="h-6 w-2/3 rounded"
                              style={{ backgroundColor: card.surface }}
                            />
                            <div
                              className="h-5 w-5 rounded-full"
                              style={{ backgroundColor: card.accent }}
                            />
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-display text-sm font-bold text-foreground">
                              {card.label}
                            </span>
                            {active && (
                              <Badge variant="accent">
                                <Check className="mr-1 h-3 w-3" aria-hidden="true" />
                                Active
                              </Badge>
                            )}
                          </div>
                          <p className="mt-1 text-[11px] text-foreground-secondary">
                            {card.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <label className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3.5">
                      <span>Density ({activeSys.settings.density})</span>
                      <select
                        aria-label="Layout density"
                        value={activeSys.settings.density}
                        onChange={(e) =>
                          updateSettings((s) => ({
                            ...s,
                            density: e.target.value as "comfortable" | "compact",
                          }))
                        }
                        className="h-8 rounded border border-border bg-card px-2 text-foreground"
                      >
                        <option value="comfortable">Comfortable</option>
                        <option value="compact">Compact</option>
                      </select>
                    </label>

                    <label className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3.5">
                      <span>Prefer reduced motion</span>
                      <input
                        type="checkbox"
                        checked={activeSys.settings.reducedMotion}
                        onChange={(e) =>
                          updateSettings((s) => ({ ...s, reducedMotion: e.target.checked }))
                        }
                      />
                    </label>
                  </div>
                </Card>
              )}

              {activeSection === "job-preferences" && (
                <Card className="p-6 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-foreground">
                        Job Preferences Snapshot
                      </h2>
                      <p className="text-foreground-secondary">
                        Synced with My Profile preferences and Matched Jobs configurable weights.
                      </p>
                    </div>
                    <Link
                      href="/profile?section=preferences"
                      className="font-semibold text-accent-secondary hover:underline"
                    >
                      Edit Full Job Preferences →
                    </Link>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-lg border border-border bg-secondary p-3.5">
                      <p className="text-[11px] text-foreground-muted">Preferred Roles</p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {activeCareer.profile.preferences.preferredRoles.join(", ")}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-secondary p-3.5">
                      <p className="text-[11px] text-foreground-muted">Work Arrangements</p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {activeCareer.profile.preferences.workArrangements.join(", ")}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-secondary p-3.5">
                      <p className="text-[11px] text-foreground-muted">Expected Compensation</p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {activeCareer.profile.preferences.currency}{" "}
                        {activeCareer.profile.preferences.salaryMin} –{" "}
                        {activeCareer.profile.preferences.salaryMax} (
                        {activeCareer.profile.preferences.salaryFrequency})
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-secondary p-3.5">
                      <p className="text-[11px] text-foreground-muted">
                        Locations &amp; Relocation
                      </p>
                      <p className="mt-0.5 font-medium text-foreground">
                        {activeCareer.profile.preferences.preferredCities.join(", ")} •{" "}
                        {activeCareer.profile.preferences.relocationPreference}
                      </p>
                    </div>
                  </div>
                </Card>
              )}

              {activeSection === "notifications" && (
                <Card className="p-6 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-foreground">
                        Notification Channel Settings
                      </h2>
                      <p className="text-foreground-secondary">
                        External channels stay disabled until backend delivery integrations connect.
                      </p>
                    </div>
                    <Link
                      href="/notifications"
                      className="font-semibold text-accent-secondary hover:underline"
                    >
                      Open Notification Center →
                    </Link>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {[
                      {
                        key: "inAppEnabled" as const,
                        label: "In-app notifications",
                        pending: false,
                      },
                      { key: "emailEnabled" as const, label: "Email digest alerts", pending: true },
                      { key: "telegramEnabled" as const, label: "Telegram alerts", pending: true },
                      {
                        key: "browserEnabled" as const,
                        label: "Browser push alerts",
                        pending: true,
                      },
                    ].map((row) => (
                      <div
                        key={row.key}
                        className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3"
                      >
                        <label className="flex items-center gap-2 text-foreground">
                          <input
                            type="checkbox"
                            checked={activeSys.notificationPrefs[row.key]}
                            disabled={row.pending || isOffline}
                            onChange={(e) =>
                              updateNotificationPrefs({ [row.key]: e.target.checked })
                            }
                          />
                          {row.label}
                        </label>
                        <Badge variant={row.pending ? "warning" : "success"}>
                          {row.pending ? "Integration pending" : "Active"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {activeSection === "resume-preferences" && (
                <Card className="p-6 text-xs">
                  <div className="border-b border-border pb-4">
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Resume Studio Policy &amp; Preferences
                    </h2>
                    <p className="text-foreground-secondary">
                      Configure page size, typography, and preferred format. Mandatory factual
                      verification and the &gt;= 80% external ATS gate cannot be disabled.
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <label htmlFor="res-pref-type" className="block font-medium text-foreground">
                        Default Resume Type
                      </label>
                      <select
                        id="res-pref-type"
                        value={activeSys.settings.resumePreferences.preferredType}
                        disabled={isOffline}
                        onChange={(e) =>
                          updateSettings((s) => ({
                            ...s,
                            resumePreferences: {
                              ...s.resumePreferences,
                              preferredType: e.target.value as ResumeTypeId,
                            },
                          }))
                        }
                        className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                      >
                        <option value="experienced">Experienced Professional</option>
                        <option value="fresher">Fresher</option>
                        <option value="career-transition">Career Transition</option>
                        <option value="internship">Internship</option>
                        <option value="job-specific">Job-Specific</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="res-pref-layout"
                        className="block font-medium text-foreground"
                      >
                        Layout Priority
                      </label>
                      <select
                        id="res-pref-layout"
                        value={activeSys.settings.resumePreferences.preferredLayout}
                        disabled={isOffline}
                        onChange={(e) =>
                          updateSettings((s) => ({
                            ...s,
                            resumePreferences: {
                              ...s.resumePreferences,
                              preferredLayout: e.target.value as LayoutFocusId,
                            },
                          }))
                        }
                        className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                      >
                        <option value="experience">Experience Focused</option>
                        <option value="skills">Skills Focused</option>
                        <option value="projects">Project Focused</option>
                        <option value="education">Education Focused</option>
                        <option value="balanced">Balanced Professional</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="res-pref-page" className="block font-medium text-foreground">
                        Page Size &amp; Export Preference
                      </label>
                      <select
                        id="res-pref-page"
                        value={`${activeSys.settings.resumePreferences.pageSize}-${activeSys.settings.resumePreferences.preferredFormat}`}
                        disabled={isOffline}
                        onChange={(e) => {
                          const [pageSize, preferredFormat] = e.target.value.split("-") as [
                            "A4" | "Letter",
                            "PDF" | "DOCX",
                          ];
                          updateSettings((s) => ({
                            ...s,
                            resumePreferences: {
                              ...s.resumePreferences,
                              pageSize,
                              preferredFormat,
                            },
                          }));
                        }}
                        className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                      >
                        <option value="A4-PDF">A4 • PDF</option>
                        <option value="A4-DOCX">A4 • DOCX</option>
                        <option value="Letter-PDF">US Letter • PDF</option>
                        <option value="Letter-DOCX">US Letter • DOCX</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="res-pref-font" className="block font-medium text-foreground">
                        Document Font Family
                      </label>
                      <select
                        id="res-pref-font"
                        value={activeSys.settings.resumePreferences.fontFamily}
                        disabled={isOffline}
                        onChange={(e) =>
                          updateSettings((s) => ({
                            ...s,
                            resumePreferences: {
                              ...s.resumePreferences,
                              fontFamily: e.target.value as
                                "Inter" | "Plus Jakarta Sans" | "Georgia Serif",
                            },
                          }))
                        }
                        className="h-9 w-full rounded-md border border-border bg-secondary px-2.5 text-foreground"
                      >
                        <option value="Inter">Inter (Clean Sans)</option>
                        <option value="Plus Jakarta Sans">Plus Jakarta Sans</option>
                        <option value="Georgia Serif">Georgia Serif</option>
                      </select>
                    </div>
                  </div>

                  <div className="mt-5 rounded-lg border border-status-warning/35 bg-secondary p-4">
                    <div className="flex items-center gap-2 font-semibold text-foreground">
                      <Lock className="h-4 w-4 text-status-warning" aria-hidden="true" />
                      Mandatory Platform Safeguards (Locked Policy)
                    </div>
                    <ul className="mt-2 space-y-1 text-[11px] text-foreground-secondary">
                      <li>• Single-column, exactly one full page ATS-friendly structure</li>
                      <li>
                        • Zero fabricated dates, metrics, or non-factual bullets (Google XYZ
                        standard)
                      </li>
                      <li>• Resume Roaster evaluation before external submission</li>
                      <li>• Minimum 80% genuine score required from EVERY external ATS provider</li>
                    </ul>
                  </div>
                </Card>
              )}

              {activeSection === "apply-agent" && applySession.bundle && (
                <Card className="p-6 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-foreground">
                        MINI Apply Agent Preferences
                      </h2>
                      <p className="text-foreground-secondary">
                        Control guided autofill permissions, eligible resume attachment policy, and
                        sensitive confirmation defaults.
                      </p>
                    </div>
                    <Link
                      href="/apply-agent"
                      className="font-semibold text-accent-secondary hover:underline"
                    >
                      Open Apply Agent →
                    </Link>
                  </div>

                  <div className="mt-4 space-y-3">
                    <label className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3.5">
                      <span>Enable Apply Agent side-panel suggestions (UI preview)</span>
                      <input
                        type="checkbox"
                        checked={applySession.bundle.preferences.autofillEnabled}
                        disabled={isOffline}
                        onChange={(e) =>
                          applySession.updatePreferences({ autofillEnabled: e.target.checked })
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3.5">
                      <span>Require explicit confirmation for sensitive declarations</span>
                      <input
                        type="checkbox"
                        checked={applySession.bundle.preferences.requireConfirmSensitive}
                        disabled={isOffline}
                        onChange={(e) =>
                          applySession.updatePreferences({
                            requireConfirmSensitive: e.target.checked,
                          })
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3.5">
                      <span>Prefer latest ATS-validated resume (&gt;= 80% external pass)</span>
                      <input
                        type="checkbox"
                        checked={applySession.bundle.preferences.preferLatestValidatedResume}
                        disabled={isOffline}
                        onChange={(e) =>
                          applySession.updatePreferences({
                            preferLatestValidatedResume: e.target.checked,
                          })
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3.5">
                      <span>Allow Other fallback when verified university is unlisted</span>
                      <input
                        type="checkbox"
                        checked={applySession.bundle.preferences.allowUniversityOtherFallback}
                        disabled={isOffline}
                        onChange={(e) =>
                          applySession.updatePreferences({
                            allowUniversityOtherFallback: e.target.checked,
                          })
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3.5">
                      <span>Auto-save approved screening answers to Answer Library</span>
                      <input
                        type="checkbox"
                        checked={applySession.bundle.preferences.autoSaveApprovedAnswers}
                        disabled={isOffline}
                        onChange={(e) =>
                          applySession.updatePreferences({
                            autoSaveApprovedAnswers: e.target.checked,
                          })
                        }
                      />
                    </label>
                  </div>
                </Card>
              )}

              {activeSection === "answer-library" && applySession.bundle && (
                <AnswerLibraryPanel
                  entries={applySession.bundle.answerLibrary}
                  disabled={isOffline}
                  onAdd={applySession.addAnswerLibraryEntry}
                  onUpdate={applySession.updateAnswerLibraryEntry}
                  onDelete={applySession.deleteAnswerLibraryEntry}
                />
              )}

              {activeSection === "career-memory" && (
                <Card className="p-6 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-4">
                    <div>
                      <h2 className="font-display text-lg font-bold text-foreground">
                        Career Memory Management
                      </h2>
                      <p className="text-foreground-secondary">
                        Inspect verified sources, conflicts ({conflictCount}), and sync state.
                      </p>
                    </div>
                    <Link
                      href="/memory"
                      className="font-semibold text-accent-secondary hover:underline"
                    >
                      Open Knowledge Graph →
                    </Link>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="rounded-lg border border-border bg-secondary p-3.5">
                      <p className="font-semibold text-foreground">
                        {activeCareer.memoryRecords.length} Stored Memory Records
                      </p>
                      <p className="mt-0.5 text-foreground-muted">
                        Last sync status: {activeCareer.lastMemorySync} (ChromaDB indexing connects
                        in backend milestone)
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          notify({
                            tone: "info",
                            title: "Career Memory export integration pending",
                            description:
                              "Structured JSON/PDF exports run once backend storage is active.",
                          })
                        }
                      >
                        Request Memory Export Preview
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="danger"
                        disabled={isOffline}
                        onClick={() =>
                          setConfirmSensitive({
                            title: "Confirm Career Memory Deletion Preview",
                            description:
                              "Deleting persistent Career Memory clears verified skills, timelines, and semantic vectors once backend storage connects.",
                            confirmLabel: "Acknowledge Deletion Preview",
                            onConfirm: () =>
                              notify({
                                tone: "info",
                                title: "Deletion request preview recorded",
                                description:
                                  "No database records were deleted during frontend milestone.",
                              }),
                          })
                        }
                      >
                        Request Memory Deletion
                      </Button>
                    </div>
                  </div>
                </Card>
              )}

              {activeSection === "connected-sources" && (
                <Card className="p-6 text-xs">
                  <div className="border-b border-border pb-4">
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Connected Job Sources
                    </h2>
                    <p className="text-foreground-secondary">
                      Authorized integrations show connection status only. Never enter raw API
                      secrets here.
                    </p>
                  </div>

                  <div className="mt-4 space-y-2.5">
                    {activeOpp.sources.map((src) => (
                      <div
                        key={src.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary p-3"
                      >
                        <div>
                          <p className="font-semibold text-foreground">
                            {src.name} ({src.platform})
                          </p>
                          <p className="text-[11px] text-foreground-muted">
                            Last sync: {src.lastSynced} • Status: {src.status}
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={src.enabled ? "secondary" : "outline"}
                          disabled={isOffline}
                          onClick={() => oppSession.toggleSourceEnabled(src.id)}
                        >
                          {src.enabled ? "Disconnect Preview" : "Enable Preview"}
                        </Button>
                      </div>
                    ))}
                  </div>
                </Card>
              )}

              {activeSection === "privacy-consent" && (
                <Card className="p-6 text-xs">
                  <div className="border-b border-border pb-4">
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Privacy and Explicit Consent Controls
                    </h2>
                    <p className="text-foreground-secondary">
                      Sensitive external AI &amp; external ATS submission toggles default to off and
                      require explicit opt-in consent.
                    </p>
                  </div>

                  <div className="mt-4 space-y-3">
                    {CONSENT_DEFINITIONS.map((def) => {
                      const granted = activeSys.settings.consents[def.id];
                      return (
                        <div
                          key={def.id}
                          className="rounded-lg border border-border bg-secondary p-4"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="flex items-center gap-2 font-semibold text-foreground">
                              <input
                                type="checkbox"
                                checked={granted}
                                disabled={isOffline}
                                onChange={(e) => handleToggleConsent(def.id, e.target.checked)}
                              />
                              {def.label}
                            </label>
                            <Badge variant={granted ? "success" : "neutral"}>
                              {granted ? "Consent Granted" : "Not Granted"}
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-foreground-secondary">{def.purpose}</p>
                          <p className="mt-1 text-[11px] text-foreground-muted">
                            Data scope: {def.sharedScope}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  <div className="mt-5 rounded-lg border border-border bg-secondary p-4">
                    <p className="font-semibold text-foreground">Recent Consent Audit Trail</p>
                    <ul className="mt-2 space-y-1 text-[11px] text-foreground-secondary">
                      {activeSys.settings.consentHistory.slice(0, 5).map((entry) => (
                        <li key={entry.id}>
                          • {entry.item} — {entry.action} ({entry.timestamp})
                        </li>
                      ))}
                    </ul>
                  </div>
                </Card>
              )}

              {activeSection === "security" && (
                <Card className="p-6 text-xs">
                  <div className="border-b border-border pb-4">
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Security &amp; Sessions
                    </h2>
                    <p className="text-foreground-secondary">
                      Live password resets, 2FA enrollment, and session tokens activate with real
                      authentication integration.
                    </p>
                  </div>

                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-secondary p-3.5">
                      <div>
                        <p className="font-semibold text-foreground">Two-Factor Authentication</p>
                        <p className="text-[11px] text-foreground-muted">
                          Status: Integration preview only
                        </p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          notify({
                            tone: "info",
                            title: "Password & 2FA endpoints pending",
                            description:
                              "Auth endpoints activate in the backend authentication milestone.",
                          })
                        }
                      >
                        Manage Password / 2FA
                      </Button>
                    </div>

                    <div className="rounded-lg border border-border bg-secondary p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-foreground">
                          Active Sessions ({activeSys.settings.security.sessions.length})
                        </span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          disabled={isOffline || activeSys.settings.security.sessions.length <= 1}
                          onClick={() => {
                            signOutOtherSessions();
                            notify({ tone: "success", title: "Other preview sessions cleared" });
                          }}
                        >
                          Sign Out Other Sessions
                        </Button>
                      </div>
                      <div className="mt-2 space-y-2">
                        {activeSys.settings.security.sessions.map((sess) => (
                          <div
                            key={sess.id}
                            className="flex items-center justify-between rounded border border-border bg-card px-3 py-2"
                          >
                            <span>
                              {sess.device} • {sess.location}
                            </span>
                            <Badge variant={sess.current ? "success" : "neutral"}>
                              {sess.active}
                            </Badge>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </Card>
              )}

              {activeSection === "data-management" && (
                <Card className="p-6 text-xs">
                  <div className="border-b border-border pb-4">
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Data Management &amp; Portability
                    </h2>
                    <p className="text-foreground-secondary">
                      Export archives and permanent account deletions execute server-side once
                      persistence is connected.
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        notify({
                          tone: "info",
                          title: "Profile & Career Memory export pending",
                          description:
                            "Server-side export packages become downloadable once storage connects.",
                        })
                      }
                    >
                      Request Profile &amp; Memory Archive
                    </Button>
                    <Link
                      href="/documents"
                      className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-secondary px-4 font-medium text-foreground hover:border-active"
                    >
                      Manage Uploaded Documents →
                    </Link>
                  </div>

                  <div className="mt-5 rounded-lg border border-status-error/35 bg-status-error/10 p-4">
                    <p className="font-semibold text-status-error">Danger Zone</p>
                    <p className="mt-1 text-foreground-secondary">
                      Request full account removal and cleanup across Career Memory and Resume
                      Studio.
                    </p>
                    <Button
                      type="button"
                      size="sm"
                      variant="danger"
                      className="mt-3"
                      disabled={isOffline}
                      onClick={() =>
                        setConfirmSensitive({
                          title: "Request Account Deletion?",
                          description:
                            "Permanent account removal deletes profile data, documents, Career Memory, and validated resume archives once connected.",
                          confirmLabel: "Acknowledge Request Preview",
                          onConfirm: () =>
                            notify({
                              tone: "info",
                              title: "Account deletion preview logged",
                              description: "No account records exist in external storage yet.",
                            }),
                        })
                      }
                    >
                      Request Account Deletion
                    </Button>
                  </div>
                </Card>
              )}

              {activeSection === "accessibility" && (
                <Card className="p-6 text-xs">
                  <div className="border-b border-border pb-4">
                    <h2 className="font-display text-lg font-bold text-foreground">
                      Accessibility Preferences
                    </h2>
                    <p className="text-foreground-secondary">
                      WCAG 2.2 AA contrast, keyboard navigation, and reduced-motion preferences.
                    </p>
                  </div>

                  <div className="mt-4 space-y-3">
                    <label className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3.5">
                      <span>High-visibility keyboard focus indicators</span>
                      <input
                        type="checkbox"
                        checked={activeSys.settings.highContrastFocus}
                        onChange={(e) =>
                          updateSettings((s) => ({ ...s, highContrastFocus: e.target.checked }))
                        }
                      />
                    </label>
                    <label className="flex items-center justify-between rounded-lg border border-border bg-secondary p-3.5">
                      <span>Verbose screen-reader hints on status badges</span>
                      <input
                        type="checkbox"
                        checked={activeSys.settings.screenReaderHints}
                        onChange={(e) =>
                          updateSettings((s) => ({ ...s, screenReaderHints: e.target.checked }))
                        }
                      />
                    </label>
                  </div>
                </Card>
              )}
            </div>
          </div>
        )}
      </div>

      <Dialog open={Boolean(confirmSensitive)} onOpenChange={() => setConfirmSensitive(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-status-warning" aria-hidden="true" />
              {confirmSensitive?.title}
            </DialogTitle>
            <DialogDescription>{confirmSensitive?.description}</DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => setConfirmSensitive(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              size="sm"
              variant="danger"
              onClick={() => {
                confirmSensitive?.onConfirm();
                setConfirmSensitive(null);
              }}
            >
              {confirmSensitive?.confirmLabel}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </WorkspaceShell>
  );
}
