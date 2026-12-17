"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AlertTriangle, ArrowRight, Cpu, FolderOpen, MapPin, Pencil, WifiOff } from "lucide-react";

import { useCareerSession } from "@/components/features/career/career-session-context";
import {
  ProfileEducationSection,
  ProfileExperienceSection,
} from "@/components/features/profile/profile-education-experience";
import { ProfilePersonalEditor } from "@/components/features/profile/profile-personal-editor";
import { ProfilePreferencesAndLinks } from "@/components/features/profile/profile-preferences-links";
import {
  PROFILE_SECTIONS,
  ProfileSectionNav,
  type ProfileSectionId,
} from "@/components/features/profile/profile-section-nav";
import {
  ProfileCertificationsAchievements,
  ProfileProjectsSection,
  ProfileSkillsSection,
} from "@/components/features/profile/profile-skills-projects";
import { ErrorState } from "@/components/feedback/error-state";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProgressRing } from "@/components/ui/progress-ring";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { calculateProfileCompleteness } from "@/lib/career/completeness";
import type { CareerScenarioId, CareerWorkspaceBundle } from "@/lib/career/types";

interface MyProfileViewProps {
  initialScenarios: Record<CareerScenarioId, CareerWorkspaceBundle>;
}

export function MyProfileView({ initialScenarios }: MyProfileViewProps) {
  const { notify } = useToast();
  const searchParams = useSearchParams();
  const { bundle, setBundle, switchScenario } = useCareerSession(initialScenarios);
  const [activeSection, setActiveSection] = React.useState<ProfileSectionId>("overview");

  const activeBundle = bundle ?? initialScenarios.active;
  const profile = activeBundle.profile;
  const isOfflineOrError = activeBundle.connectionState !== "online";

  React.useEffect(() => {
    const requested = searchParams.get("section");
    if (requested && PROFILE_SECTIONS.some((section) => section.id === requested)) {
      setActiveSection(requested as ProfileSectionId);
      const el = document.getElementById(requested);
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    }
  }, [searchParams]);

  const handleSelectSection = (sectionId: ProfileSectionId) => {
    setActiveSection(sectionId);
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const completeness = calculateProfileCompleteness(profile);
  const fullName =
    `${profile.personal.firstName} ${profile.personal.lastName}`.trim() || "Candidate Profile";
  const initials =
    `${profile.personal.firstName.charAt(0)}${profile.personal.lastName.charAt(0)}`.trim() || "CP";
  const locationLabel =
    [profile.personal.city, profile.personal.country].filter(Boolean).join(", ") ||
    "Location not set";
  const primaryRole = profile.preferences.preferredRoles[0] || "Preferred role not set";

  const updateProfile = (
    updater: (prev: CareerWorkspaceBundle["profile"]) => CareerWorkspaceBundle["profile"],
    toastTitle: string
  ) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return { ...prev, profile: updater(prev.profile) };
    });
    notify({
      tone: "success",
      title: toastTitle,
      description: "Saved in temporary development session state.",
    });
  };

  return (
    <WorkspaceShell
      pageTitle="My Profile"
      breadcrumbGroup="My Career"
      candidate={{
        ...activeBundle.shellSummary.candidate,
        fullName,
        initials,
        headline: profile.personal.headline || "Profile Incomplete",
        profileCompletion: completeness.percentage,
      }}
      jobs={activeBundle.shellSummary.jobs}
      resumes={activeBundle.shellSummary.resumes}
      notifications={activeBundle.shellSummary.notifications}
      isDevPreview={activeBundle.isIllustrativePreview}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-secondary/70 px-4 py-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">Illustrative Portfolio</Badge>
            <span className="text-foreground-secondary">
              Changes stay in temporary development state until database persistence is connected.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="profile-scenario" className="text-foreground-muted">
              Scenario:
            </label>
            <select
              id="profile-scenario"
              value={activeBundle.scenario}
              onChange={(e) => switchScenario(e.target.value as CareerScenarioId)}
              className="h-8 rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="active">Experienced Candidate</option>
              <option value="fresher">Fresher Profile</option>
              <option value="incomplete-profile">Incomplete Profile</option>
              <option value="new-candidate">New Candidate</option>
              <option value="offline">Offline State</option>
              <option value="api-error">API Unavailable</option>
            </select>
          </div>
        </div>

        {activeBundle.connectionState === "offline" && (
          <div
            role="status"
            className="flex items-center gap-2.5 rounded-lg border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs text-foreground"
          >
            <WifiOff className="h-4 w-4 text-status-warning" aria-hidden="true" />
            <span>Offline preview active — editing actions are temporarily disabled.</span>
          </div>
        )}

        {activeBundle.connectionState === "api-error" ? (
          <ErrorState
            title="Profile service unavailable"
            code="api_unavailable"
            message="Unable to load candidate profile records from backend services."
            onRetry={() => switchScenario("active")}
          />
        ) : (
          <>
            <Card id="overview" className="overflow-hidden bg-hero-aura p-6">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <Avatar initials={initials} alt={fullName} size="lg" />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-2xl font-bold text-foreground">
                        {fullName}
                      </h2>
                      <Badge variant="info" className="capitalize">
                        {profile.track} track
                      </Badge>
                      <Badge variant="neutral">Session Draft</Badge>
                    </div>
                    <p className="text-sm font-medium text-foreground-secondary">
                      {profile.personal.headline || "Add a professional headline"}
                    </p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-foreground-muted">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {locationLabel}
                      </span>
                      <span>Preferred: {primaryRole}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-3 rounded-lg border border-border bg-card/85 px-4 py-2.5">
                    <ProgressRing
                      value={completeness.percentage}
                      size={46}
                      strokeWidth={4}
                      label="Profile completeness"
                    />
                    <div className="text-xs">
                      <p className="font-semibold text-foreground">Profile Completeness</p>
                      <p className="text-foreground-muted">
                        {completeness.completedCount}/{completeness.totalCount} applicable checks
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <Button type="button" size="sm" onClick={() => handleSelectSection("personal")}>
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit Profile
                    </Button>
                    <Link
                      href="/documents"
                      className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium text-foreground hover:border-active hover:bg-elevated"
                    >
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Manage Documents
                    </Link>
                  </div>
                </div>
              </div>

              {completeness.missingSections.length > 0 && (
                <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-status-warning/35 bg-card/85 px-4 py-3 text-xs">
                  <div className="flex items-center gap-2 text-foreground-secondary">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-status-warning" />
                    <span>
                      Missing applicable sections:{" "}
                      {completeness.missingSections.map((m) => m.label).join(", ")}.
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {completeness.missingSections.map((missing) => (
                      <button
                        key={`${missing.sectionId}-${missing.label}`}
                        type="button"
                        onClick={() => handleSelectSection(missing.sectionId as ProfileSectionId)}
                        className="font-medium text-accent-secondary hover:underline"
                      >
                        Fix {missing.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </Card>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <aside className="lg:col-span-3">
                <Card className="sticky top-24 p-3">
                  <ProfileSectionNav
                    activeSection={activeSection}
                    onSelectSection={handleSelectSection}
                  />
                  <div className="mt-4 hidden border-t border-border pt-3 lg:block">
                    <Link
                      href="/memory"
                      className="flex items-center justify-between rounded-md bg-secondary px-3 py-2 text-xs font-medium text-foreground-secondary hover:bg-elevated hover:text-foreground"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Cpu className="h-3.5 w-3.5 text-accent-cyan" />
                        Career Memory
                      </span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </Card>
              </aside>

              <div className="space-y-6 lg:col-span-9">
                <ProfilePersonalEditor
                  personal={profile.personal}
                  disabled={isOfflineOrError}
                  onSave={(updated) =>
                    updateProfile(
                      (prev) => ({ ...prev, personal: updated }),
                      "Personal details updated"
                    )
                  }
                />

                <ProfileEducationSection
                  records={profile.education}
                  disabled={isOfflineOrError}
                  onChange={(education) =>
                    updateProfile((prev) => ({ ...prev, education }), "Education updated")
                  }
                />

                <ProfileExperienceSection
                  track={profile.track}
                  onTrackChange={(track) =>
                    updateProfile((prev) => ({ ...prev, track }), `Switched to ${track} path`)
                  }
                  records={profile.experience}
                  disabled={isOfflineOrError}
                  onChange={(experience) =>
                    updateProfile((prev) => ({ ...prev, experience }), "Experience updated")
                  }
                />

                <ProfileSkillsSection
                  skills={profile.skills}
                  disabled={isOfflineOrError}
                  onChange={(skills) =>
                    updateProfile((prev) => ({ ...prev, skills }), "Skills updated")
                  }
                />

                <ProfileProjectsSection
                  projects={profile.projects}
                  disabled={isOfflineOrError}
                  onChange={(projects) =>
                    updateProfile((prev) => ({ ...prev, projects }), "Projects updated")
                  }
                />

                <ProfileCertificationsAchievements
                  certifications={profile.certifications}
                  achievements={profile.achievements}
                  disabled={isOfflineOrError}
                  onChangeCertifications={(certifications) =>
                    updateProfile((prev) => ({ ...prev, certifications }), "Certifications updated")
                  }
                  onChangeAchievements={(achievements) =>
                    updateProfile((prev) => ({ ...prev, achievements }), "Achievements updated")
                  }
                />

                <ProfilePreferencesAndLinks
                  preferences={profile.preferences}
                  links={profile.links}
                  disabled={isOfflineOrError}
                  onSavePreferences={(preferences) =>
                    updateProfile((prev) => ({ ...prev, preferences }), "Job preferences updated")
                  }
                  onSaveLinks={(links) =>
                    updateProfile((prev) => ({ ...prev, links }), "Professional links updated")
                  }
                />
              </div>
            </div>
          </>
        )}
      </div>
    </WorkspaceShell>
  );
}
