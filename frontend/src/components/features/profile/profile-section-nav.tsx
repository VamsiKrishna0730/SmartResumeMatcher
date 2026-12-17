"use client";

import {
  Award,
  Briefcase,
  Compass,
  FolderGit2,
  GraduationCap,
  Layers,
  Link2,
  Sparkles,
  Trophy,
  User,
} from "lucide-react";

import { cn } from "@/lib/utils";

export const PROFILE_SECTIONS = [
  { id: "overview", label: "Overview", icon: Layers },
  { id: "personal", label: "Personal Details", icon: User },
  { id: "education", label: "Education", icon: GraduationCap },
  { id: "experience", label: "Experience", icon: Briefcase },
  { id: "skills", label: "Skills", icon: Sparkles },
  { id: "projects", label: "Projects", icon: FolderGit2 },
  { id: "certifications", label: "Certifications", icon: Award },
  { id: "achievements", label: "Achievements", icon: Trophy },
  { id: "preferences", label: "Job Preferences", icon: Compass },
  { id: "links", label: "Professional Links", icon: Link2 },
] as const;

export type ProfileSectionId = (typeof PROFILE_SECTIONS)[number]["id"];

interface ProfileSectionNavProps {
  activeSection: ProfileSectionId;
  onSelectSection: (section: ProfileSectionId) => void;
}

export function ProfileSectionNav({ activeSection, onSelectSection }: ProfileSectionNavProps) {
  return (
    <nav aria-label="Profile sections" className="w-full">
      <div className="flex gap-1.5 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
        {PROFILE_SECTIONS.map((item) => {
          const Icon = item.icon;
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              aria-current={active ? "location" : undefined}
              className={cn(
                "flex shrink-0 items-center gap-2.5 rounded-md px-3 py-2 text-left text-xs font-medium transition-colors duration-fast",
                active
                  ? "bg-accent-soft text-foreground shadow-card"
                  : "text-foreground-secondary hover:bg-elevated hover:text-foreground"
              )}
            >
              <Icon
                className={cn(
                  "h-3.5 w-3.5 shrink-0",
                  active ? "text-accent-secondary" : "text-foreground-muted"
                )}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
