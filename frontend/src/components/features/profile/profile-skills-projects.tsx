"use client";

import * as React from "react";
import Link from "next/link";
import {
  Award,
  ExternalLink,
  FileText,
  FolderGit2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
} from "lucide-react";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  type AchievementRecord,
  type CertificationRecord,
  type ProjectClassification,
  type ProjectRecord,
  SKILL_CATEGORIES,
  type SkillCategory,
  type SkillProficiency,
  type SkillRecord,
} from "@/lib/career/types";

interface SkillsSectionProps {
  skills: SkillRecord[];
  onChange: (skills: SkillRecord[]) => void;
  disabled?: boolean;
}

export function ProfileSkillsSection({ skills, onChange, disabled = false }: SkillsSectionProps) {
  const [search, setSearch] = React.useState("");
  const [selectedCategory, setSelectedCategory] = React.useState<SkillCategory | "All">("All");
  const [newName, setNewName] = React.useState("");
  const [newCategory, setNewCategory] = React.useState<SkillCategory>("Programming languages");
  const [newProficiency, setNewProficiency] = React.useState<SkillProficiency>("Intermediate");
  const [newDuration, setNewDuration] = React.useState("1 year");

  const filtered = skills.filter((item) => {
    const matchesCat = selectedCategory === "All" || item.category === selectedCategory;
    const matchesQuery =
      !search.trim() ||
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.category.toLowerCase().includes(search.toLowerCase());
    return matchesCat && matchesQuery;
  });

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    const created: SkillRecord = {
      id: `sk-${Date.now()}`,
      name: trimmed,
      category: newCategory,
      proficiency: newProficiency,
      experienceDuration: newDuration.trim() || "Declared",
      evidenceSource: "Candidate entered",
      supportingDocumentId: null,
      verificationStatus: "Candidate entered",
    };
    onChange([created, ...skills]);
    setNewName("");
  };

  return (
    <Card id="skills" className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">
            Technical &amp; Soft Skills
          </h2>
          <p className="text-xs text-foreground-secondary">
            Categorized skills with candidate-declared proficiency, experience duration, and
            evidence links.
          </p>
        </div>
        <Badge variant="accent">{skills.length} skills</Badge>
      </div>

      <form
        onSubmit={handleAdd}
        className="mt-4 grid grid-cols-1 gap-3 rounded-lg border border-border bg-secondary p-4 sm:grid-cols-12"
      >
        <div className="sm:col-span-4">
          <Input
            label="Add skill"
            placeholder="e.g. GraphQL, Kubernetes"
            value={newName}
            disabled={disabled}
            onChange={(e) => setNewName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5 sm:col-span-3">
          <label
            htmlFor="skill-cat"
            className="block text-xs font-medium text-foreground-secondary"
          >
            Category
          </label>
          <select
            id="skill-cat"
            value={newCategory}
            disabled={disabled}
            onChange={(e) => setNewCategory(e.target.value as SkillCategory)}
            className="h-10 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
          >
            {SKILL_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5 sm:col-span-2">
          <label
            htmlFor="skill-prof"
            className="block text-xs font-medium text-foreground-secondary"
          >
            Proficiency
          </label>
          <select
            id="skill-prof"
            value={newProficiency}
            disabled={disabled}
            onChange={(e) => setNewProficiency(e.target.value as SkillProficiency)}
            className="h-10 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
          >
            {(["Beginner", "Intermediate", "Advanced", "Expert"] as const).map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </select>
        </div>
        <div className="sm:col-span-2">
          <Input
            label="Duration"
            value={newDuration}
            disabled={disabled}
            onChange={(e) => setNewDuration(e.target.value)}
          />
        </div>
        <div className="flex items-end sm:col-span-1">
          <Button
            type="submit"
            aria-label="Submit skill"
            title="Submit skill"
            disabled={disabled || !newName.trim()}
            className="w-full"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
          </Button>
        </div>
      </form>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-xs">
          <Search
            className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-foreground-muted"
            aria-hidden="true"
          />
          <input
            type="text"
            aria-label="Search skills"
            placeholder="Search skills or category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-10 w-full rounded-md border border-border bg-secondary pl-9 pr-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
          />
        </div>

        <select
          aria-label="Filter skills by category"
          value={selectedCategory}
          onChange={(e) => setSelectedCategory(e.target.value as SkillCategory | "All")}
          className="h-10 rounded-md border border-border bg-secondary px-3 text-xs text-foreground"
        >
          <option value="All">All categories ({SKILL_CATEGORIES.length})</option>
          {SKILL_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 space-y-2.5">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Sparkles}
            title="No skills matching filter"
            description="Add technical or soft skills above or reset the category filter."
          />
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {filtered.map((skill) => (
              <div
                key={skill.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-border bg-secondary/70 p-3.5"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-foreground">{skill.name}</span>
                    <Badge variant="neutral">{skill.proficiency}</Badge>
                    <Badge
                      variant={
                        skill.verificationStatus === "Document supported" ||
                        skill.verificationStatus === "Candidate confirmed"
                          ? "success"
                          : skill.verificationStatus === "Awaiting confirmation"
                            ? "warning"
                            : "info"
                      }
                    >
                      {skill.verificationStatus}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-foreground-secondary">
                    {skill.category} • {skill.experienceDuration}
                  </p>
                  <div className="flex items-center gap-2 text-[11px] text-foreground-muted">
                    <span>Evidence: {skill.evidenceSource}</span>
                    {skill.supportingDocumentId && (
                      <Link
                        href={`/documents?doc=${skill.supportingDocumentId}`}
                        className="font-medium text-accent-secondary hover:underline"
                      >
                        Open doc
                      </Link>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={disabled}
                  aria-label={`Remove ${skill.name}`}
                  onClick={() => onChange(skills.filter((s) => s.id !== skill.id))}
                  className="h-8 w-8 shrink-0 text-status-error"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

interface ProjectsSectionProps {
  projects: ProjectRecord[];
  onChange: (projects: ProjectRecord[]) => void;
  disabled?: boolean;
}

export function ProfileProjectsSection({
  projects,
  onChange,
  disabled = false,
}: ProjectsSectionProps) {
  const [adding, setAdding] = React.useState(false);
  const [title, setTitle] = React.useState("");
  const [classification, setClassification] = React.useState<ProjectClassification>("Personal");
  const [role, setRole] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [techText, setTechText] = React.useState("");
  const [githubUrl, setGithubUrl] = React.useState("");

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) return;
    const item: ProjectRecord = {
      id: `proj-${Date.now()}`,
      title: title.trim(),
      classification,
      description: description.trim(),
      role: role.trim() || "Developer",
      startDate: "2025-01",
      endDate: "2025-06",
      technologies: techText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      responsibilities: [],
      outcomes: [],
      githubUrl: githubUrl.trim(),
      liveDemoUrl: "",
      supportingDocumentId: null,
    };
    onChange([item, ...projects]);
    setAdding(false);
    setTitle("");
    setRole("");
    setDescription("");
    setTechText("");
    setGithubUrl("");
  };

  return (
    <Card id="projects" className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">Projects</h2>
          <p className="text-xs text-foreground-secondary">
            Academic, personal, and professional builds kept distinct from formal employment.
          </p>
        </div>
        <Button type="button" size="sm" disabled={disabled} onClick={() => setAdding((v) => !v)}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Project
        </Button>
      </div>

      {adding && (
        <form
          onSubmit={handleAdd}
          className="mt-4 space-y-3 rounded-lg border border-border bg-secondary p-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Project title *"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <Input label="Role" value={role} onChange={(e) => setRole(e.target.value)} />
            <div className="space-y-1.5">
              <label
                htmlFor="proj-class"
                className="block text-xs font-medium text-foreground-secondary"
              >
                Classification
              </label>
              <select
                id="proj-class"
                value={classification}
                onChange={(e) => setClassification(e.target.value as ProjectClassification)}
                className="h-10 w-full rounded-md border border-border bg-card px-2.5 text-xs text-foreground"
              >
                <option value="Personal">Personal</option>
                <option value="Academic">Academic</option>
                <option value="Professional">Professional</option>
              </select>
            </div>
          </div>
          <Input
            label="Project description *"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Technologies (comma-separated)"
              value={techText}
              onChange={(e) => setTechText(e.target.value)}
            />
            <Input
              label="GitHub URL (optional)"
              value={githubUrl}
              onChange={(e) => setGithubUrl(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={() => setAdding(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={!title.trim() || !description.trim()}>
              Save Project
            </Button>
          </div>
        </form>
      )}

      <div className="mt-4 space-y-3">
        {projects.length === 0 ? (
          <EmptyState
            icon={FolderGit2}
            title="No projects added yet"
            description="Add academic, personal, or professional projects to strengthen Career Memory."
            actionLabel="Add Project"
            onAction={() => setAdding(true)}
          />
        ) : (
          projects.map((proj) => (
            <div key={proj.id} className="rounded-lg border border-border bg-secondary/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-semibold text-foreground">
                      {proj.title}
                    </h3>
                    <Badge variant="accent">{proj.classification}</Badge>
                    <span className="font-mono text-[11px] text-foreground-muted">
                      {proj.startDate} – {proj.endDate}
                    </span>
                  </div>
                  <p className="text-xs text-foreground-secondary">{proj.description}</p>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={disabled}
                  aria-label={`Remove ${proj.title}`}
                  onClick={() => onChange(projects.filter((p) => p.id !== proj.id))}
                  className="h-8 w-8 text-status-error"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              {proj.technologies.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {proj.technologies.map((tech) => (
                    <Badge key={tech} variant="neutral">
                      {tech}
                    </Badge>
                  ))}
                </div>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
                {proj.githubUrl && (
                  <a
                    href={proj.githubUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-accent-secondary hover:underline"
                  >
                    GitHub
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                {proj.liveDemoUrl && (
                  <a
                    href={proj.liveDemoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-accent-cyan hover:underline"
                  >
                    Live Demo
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </a>
                )}
                {proj.supportingDocumentId && (
                  <Link
                    href={`/documents?doc=${proj.supportingDocumentId}`}
                    className="inline-flex items-center gap-1 font-medium text-foreground-secondary hover:text-foreground"
                  >
                    <FileText className="h-3 w-3" aria-hidden="true" />
                    Supporting document
                  </Link>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

interface CertificationsAchievementsProps {
  certifications: CertificationRecord[];
  achievements: AchievementRecord[];
  onChangeCertifications: (items: CertificationRecord[]) => void;
  onChangeAchievements: (items: AchievementRecord[]) => void;
  disabled?: boolean;
}

export function ProfileCertificationsAchievements({
  certifications,
  achievements,
  onChangeCertifications,
  onChangeAchievements,
  disabled = false,
}: CertificationsAchievementsProps) {
  const [certName, setCertName] = React.useState("");
  const [certIssuer, setCertIssuer] = React.useState("");
  const [achTitle, setAchTitle] = React.useState("");
  const [achIssuer, setAchIssuer] = React.useState("");

  const addCert = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certName.trim() || !certIssuer.trim()) return;
    onChangeCertifications([
      {
        id: `cert-${Date.now()}`,
        name: certName.trim(),
        issuingOrganization: certIssuer.trim(),
        issueDate: "2026-01",
        expirationDate: "",
        credentialId: "Pending ID",
        verificationUrl: "",
        associatedDocumentId: null,
      },
      ...certifications,
    ]);
    setCertName("");
    setCertIssuer("");
  };

  const addAchievement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!achTitle.trim()) return;
    onChangeAchievements([
      {
        id: `ach-${Date.now()}`,
        title: achTitle.trim(),
        issuer: achIssuer.trim() || "Self-reported",
        date: "2026-01",
        description: "Added in temporary profile session.",
        associatedDocumentId: null,
      },
      ...achievements,
    ]);
    setAchTitle("");
    setAchIssuer("");
  };

  return (
    <div className="space-y-6">
      <Card id="certifications" className="p-6">
        <div className="border-b border-border pb-4">
          <h2 className="font-display text-lg font-semibold text-foreground">Certifications</h2>
          <p className="text-xs text-foreground-secondary">
            Verified credentials with credential IDs and associated certificate documents.
          </p>
        </div>

        <form onSubmit={addCert} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-5">
            <Input
              label="Certificate name"
              placeholder="e.g. Kubernetes Administrator"
              value={certName}
              disabled={disabled}
              onChange={(e) => setCertName(e.target.value)}
            />
          </div>
          <div className="sm:col-span-5">
            <Input
              label="Issuing organization"
              placeholder="e.g. CNCF"
              value={certIssuer}
              disabled={disabled}
              onChange={(e) => setCertIssuer(e.target.value)}
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <Button type="submit" disabled={disabled || !certName.trim()} className="w-full">
              Add
            </Button>
          </div>
        </form>

        <div className="mt-4 space-y-3">
          {certifications.length === 0 ? (
            <EmptyState
              icon={Award}
              title="No certifications added"
              description="Add earned certifications or upload certificate files in Document Manager."
            />
          ) : (
            certifications.map((cert) => (
              <div
                key={cert.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-border bg-secondary/70 p-4"
              >
                <div className="space-y-1">
                  <p className="font-display text-sm font-semibold text-foreground">{cert.name}</p>
                  <p className="text-xs text-foreground-secondary">
                    {cert.issuingOrganization} • Issued {cert.issueDate}
                    {cert.expirationDate ? ` • Expires ${cert.expirationDate}` : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
                    <span className="font-mono text-[11px] text-foreground-muted">
                      ID: {cert.credentialId}
                    </span>
                    {cert.associatedDocumentId && (
                      <Link
                        href={`/documents?doc=${cert.associatedDocumentId}`}
                        className="inline-flex items-center gap-1 font-medium text-accent-secondary hover:underline"
                      >
                        <FileText className="h-3 w-3" aria-hidden="true" />
                        Open supporting certificate
                      </Link>
                    )}
                  </div>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={disabled}
                  aria-label={`Remove ${cert.name}`}
                  onClick={() =>
                    onChangeCertifications(certifications.filter((c) => c.id !== cert.id))
                  }
                  className="h-8 w-8 text-status-error"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))
          )}
        </div>
      </Card>

      <Card id="achievements" className="p-6">
        <div className="border-b border-border pb-4">
          <h2 className="font-display text-lg font-semibold text-foreground">Achievements</h2>
          <p className="text-xs text-foreground-secondary">
            Honors, awards, publications, and recognition records.
          </p>
        </div>

        <form onSubmit={addAchievement} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-6">
            <Input
              label="Achievement title"
              placeholder="e.g. Open Source Maintainer Award"
              value={achTitle}
              disabled={disabled}
              onChange={(e) => setAchTitle(e.target.value)}
            />
          </div>
          <div className="sm:col-span-4">
            <Input
              label="Issuer / Event"
              value={achIssuer}
              disabled={disabled}
              onChange={(e) => setAchIssuer(e.target.value)}
            />
          </div>
          <div className="flex items-end sm:col-span-2">
            <Button type="submit" disabled={disabled || !achTitle.trim()} className="w-full">
              Add
            </Button>
          </div>
        </form>

        <div className="mt-4 space-y-3">
          {achievements.length === 0 ? (
            <EmptyState
              icon={Trophy}
              title="No achievements added"
              description="Record notable awards, competition results, or recognitions."
            />
          ) : (
            achievements.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-lg border border-border bg-secondary/70 p-4"
              >
                <div className="space-y-1">
                  <p className="font-display text-sm font-semibold text-foreground">{item.title}</p>
                  <p className="text-xs text-foreground-secondary">
                    {item.issuer} • {item.date}
                  </p>
                  <p className="text-xs text-foreground-muted">{item.description}</p>
                </div>
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  disabled={disabled}
                  aria-label={`Remove ${item.title}`}
                  onClick={() => onChangeAchievements(achievements.filter((a) => a.id !== item.id))}
                  className="h-8 w-8 text-status-error"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
            ))
          )}
        </div>
      </Card>
    </div>
  );
}
