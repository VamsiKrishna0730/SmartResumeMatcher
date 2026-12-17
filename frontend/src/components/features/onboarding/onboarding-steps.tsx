"use client";

import * as React from "react";
import { FileText, GraduationCap, Plus, Search, Trash2, UploadCloud, X } from "lucide-react";

import type {
  OnboardingState,
  StagedDocument,
  WorkArrangementOption,
} from "@/components/features/onboarding/types";
import { SUGGESTED_SKILLS } from "@/components/features/onboarding/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

interface StepProps {
  data: OnboardingState;
  setData: React.Dispatch<React.SetStateAction<OnboardingState>>;
  errors: Record<string, string>;
}

export function StepPersonalInfo({ data, setData, errors }: StepProps) {
  const update = (field: keyof OnboardingState["personal"], value: string) => {
    setData((prev) => ({
      ...prev,
      personal: { ...prev.personal, [field]: value },
    }));
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Full name *"
          placeholder="Ganesh Rao"
          value={data.personal.fullName}
          error={errors.fullName}
          onChange={(e) => update("fullName", e.target.value)}
        />
        <Input
          label="Target headline *"
          placeholder="Full-Stack Software Engineer"
          value={data.personal.headline}
          error={errors.headline}
          onChange={(e) => update("headline", e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Input
          label="Current city & country *"
          placeholder="Bengaluru, India"
          value={data.personal.location}
          error={errors.location}
          onChange={(e) => update("location", e.target.value)}
        />
        <Input
          label="Phone (optional)"
          placeholder="+91 98765 00000"
          value={data.personal.phone}
          onChange={(e) => update("phone", e.target.value)}
        />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input
          label="LinkedIn URL (optional)"
          placeholder="https://linkedin.com/in/..."
          value={data.personal.linkedinUrl}
          onChange={(e) => update("linkedinUrl", e.target.value)}
        />
        <Input
          label="GitHub URL (optional)"
          placeholder="https://github.com/..."
          value={data.personal.githubUrl}
          onChange={(e) => update("githubUrl", e.target.value)}
        />
        <Input
          label="Portfolio URL (optional)"
          placeholder="https://..."
          value={data.personal.portfolioUrl}
          onChange={(e) => update("portfolioUrl", e.target.value)}
        />
      </div>
    </div>
  );
}

export function StepEducation({ data, setData, errors }: StepProps) {
  const addEntry = () => {
    setData((prev) => ({
      ...prev,
      education: [
        ...prev.education,
        {
          id: `edu-${Date.now()}`,
          institution: "",
          degree: "",
          fieldOfStudy: "",
          graduationYear: "",
        },
      ],
    }));
  };

  const removeEntry = (id: string) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.filter((item) => item.id !== id),
    }));
  };

  const updateEntry = (
    id: string,
    field: "institution" | "degree" | "fieldOfStudy" | "graduationYear",
    value: string
  ) => {
    setData((prev) => ({
      ...prev,
      education: prev.education.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  return (
    <div className="space-y-4">
      {errors.education && <p className="text-xs text-status-error">{errors.education}</p>}
      {data.education.map((entry, idx) => (
        <Card key={entry.id} className="space-y-4 bg-secondary p-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-foreground">
              <GraduationCap className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
              Education Entry {idx + 1}
            </span>
            {data.education.length > 1 && (
              <Button type="button" variant="ghost" size="sm" onClick={() => removeEntry(entry.id)}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </Button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Institution *"
              placeholder="National Institute of Technology"
              value={entry.institution}
              onChange={(e) => updateEntry(entry.id, "institution", e.target.value)}
            />
            <Input
              label="Degree *"
              placeholder="B.Tech / B.S."
              value={entry.degree}
              onChange={(e) => updateEntry(entry.id, "degree", e.target.value)}
            />
            <Input
              label="Field of study (optional)"
              placeholder="Computer Science"
              value={entry.fieldOfStudy}
              onChange={(e) => updateEntry(entry.id, "fieldOfStudy", e.target.value)}
            />
            <Input
              label="Graduation year (optional)"
              placeholder="2025"
              value={entry.graduationYear}
              onChange={(e) => updateEntry(entry.id, "graduationYear", e.target.value)}
            />
          </div>
        </Card>
      ))}

      <Button type="button" variant="outline" size="sm" onClick={addEntry}>
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
        Add another education entry
      </Button>
    </div>
  );
}

export function StepExperience({ data, setData, errors }: StepProps) {
  const addExperience = () => {
    setData((prev) => ({
      ...prev,
      experience: [
        ...prev.experience,
        {
          id: `exp-${Date.now()}`,
          roleTitle: "",
          company: "",
          duration: "",
          highlights: "",
        },
      ],
    }));
  };

  const removeExperience = (id: string) => {
    setData((prev) => ({
      ...prev,
      experience: prev.experience.filter((item) => item.id !== id),
    }));
  };

  const updateExperience = (
    id: string,
    field: "roleTitle" | "company" | "duration" | "highlights",
    value: string
  ) => {
    setData((prev) => ({
      ...prev,
      experience: prev.experience.map((item) =>
        item.id === id ? { ...item, [field]: value } : item
      ),
    }));
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <p className="text-xs font-medium text-foreground-secondary">Candidate career path</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setData((prev) => ({ ...prev, track: "fresher" }))}
            className={`rounded-md border p-4 text-left transition-colors ${
              data.track === "fresher"
                ? "border-active bg-elevated"
                : "border-border bg-secondary hover:border-active/60"
            }`}
          >
            <p className="font-display text-sm font-semibold text-foreground">
              Fresher / Recent Graduate
            </p>
            <p className="mt-1 text-xs text-foreground-secondary">
              Prioritize education, projects, and technical skills; work history is optional.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setData((prev) => ({ ...prev, track: "experienced" }))}
            className={`rounded-md border p-4 text-left transition-colors ${
              data.track === "experienced"
                ? "border-active bg-elevated"
                : "border-border bg-secondary hover:border-active/60"
            }`}
          >
            <p className="font-display text-sm font-semibold text-foreground">
              Experienced Candidate
            </p>
            <p className="mt-1 text-xs text-foreground-secondary">
              Include verified roles, organizations, and measurable responsibilities.
            </p>
          </button>
        </div>
      </div>

      {errors.experience && <p className="text-xs text-status-error">{errors.experience}</p>}

      {data.track === "experienced" && (
        <div className="space-y-4">
          {data.experience.map((entry, idx) => (
            <Card key={entry.id} className="space-y-4 bg-secondary p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground">Experience {idx + 1}</span>
                {data.experience.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeExperience(entry.id)}
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Remove
                  </Button>
                )}
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Input
                  label="Role title *"
                  placeholder="Software Engineer"
                  value={entry.roleTitle}
                  onChange={(e) => updateExperience(entry.id, "roleTitle", e.target.value)}
                />
                <Input
                  label="Company *"
                  placeholder="Organization name"
                  value={entry.company}
                  onChange={(e) => updateExperience(entry.id, "company", e.target.value)}
                />
                <Input
                  label="Duration (optional)"
                  placeholder="2023 – Present"
                  value={entry.duration}
                  onChange={(e) => updateExperience(entry.id, "duration", e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor={`highlights-${entry.id}`}
                  className="block text-xs font-medium text-foreground-secondary"
                >
                  Verified responsibilities &amp; outcomes (optional)
                </label>
                <textarea
                  id={`highlights-${entry.id}`}
                  rows={2}
                  placeholder="Describe work completed without inventing unsupported metrics..."
                  value={entry.highlights}
                  onChange={(e) => updateExperience(entry.id, "highlights", e.target.value)}
                  className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
                />
              </div>
            </Card>
          ))}

          <Button type="button" variant="outline" size="sm" onClick={addExperience}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add another role
          </Button>
        </div>
      )}
    </div>
  );
}

export function StepSkills({ data, setData, errors }: StepProps) {
  const [query, setQuery] = React.useState("");

  const filtered = SUGGESTED_SKILLS.filter(
    (skill) => skill.toLowerCase().includes(query.toLowerCase()) && !data.skills.includes(skill)
  );

  const addSkill = (skill: string) => {
    const trimmed = skill.trim();
    if (!trimmed || data.skills.includes(trimmed)) return;
    setData((prev) => ({ ...prev, skills: [...prev.skills, trimmed] }));
    setQuery("");
  };

  const removeSkill = (skill: string) => {
    setData((prev) => ({
      ...prev,
      skills: prev.skills.filter((item) => item !== skill),
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-[34px] h-4 w-4 text-foreground-muted"
            aria-hidden="true"
          />
          <Input
            label="Search or add technical skills *"
            placeholder="Type a skill (e.g. TypeScript, FastAPI)..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          type="button"
          variant="secondary"
          disabled={!query.trim()}
          onClick={() => addSkill(query)}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add skill
        </Button>
      </div>

      {errors.skills && <p className="text-xs text-status-error">{errors.skills}</p>}

      <div className="space-y-2">
        <p className="text-xs font-medium text-foreground-secondary">
          Selected skills ({data.skills.length})
        </p>
        {data.skills.length === 0 ? (
          <p className="text-xs text-foreground-muted">
            Select from suggestions below or add custom skills above.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {data.skills.map((skill) => (
              <Badge key={skill} variant="accent" className="pr-1.5">
                <span>{skill}</span>
                <button
                  type="button"
                  aria-label={`Remove ${skill}`}
                  onClick={() => removeSkill(skill)}
                  className="rounded-full p-0.5 hover:bg-card"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-2 border-t border-border pt-4">
        <p className="text-xs font-medium text-foreground-muted">Suggested skills</p>
        <div className="flex flex-wrap gap-2">
          {filtered.map((skill) => (
            <button
              key={skill}
              type="button"
              onClick={() => addSkill(skill)}
              className="inline-flex items-center gap-1 rounded-full border border-border bg-secondary px-3 py-1 text-xs text-foreground-secondary transition-colors hover:border-active hover:text-foreground"
            >
              <Plus className="h-3 w-3" aria-hidden="true" />
              {skill}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function StepProjectsCerts({ data, setData }: StepProps) {
  const addProject = () => {
    setData((prev) => ({
      ...prev,
      projects: [...prev.projects, { id: `proj-${Date.now()}`, name: "", summary: "", link: "" }],
    }));
  };

  const addCert = () => {
    setData((prev) => ({
      ...prev,
      certifications: [
        ...prev.certifications,
        { id: `cert-${Date.now()}`, name: "", issuer: "", year: "" },
      ],
    }));
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-foreground">Projects (optional)</p>
          <Button type="button" variant="outline" size="sm" onClick={addProject}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add project
          </Button>
        </div>

        {data.projects.map((project, idx) => (
          <Card key={project.id} className="space-y-3 bg-secondary p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-foreground-secondary">
                Project {idx + 1}
              </span>
              {data.projects.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() =>
                    setData((prev) => ({
                      ...prev,
                      projects: prev.projects.filter((p) => p.id !== project.id),
                    }))
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input
                label="Project name"
                placeholder="Career Memory Engine"
                value={project.name}
                onChange={(e) =>
                  setData((prev) => ({
                    ...prev,
                    projects: prev.projects.map((p) =>
                      p.id === project.id ? { ...p, name: e.target.value } : p
                    ),
                  }))
                }
              />
              <Input
                label="Repository / Demo link"
                placeholder="https://github.com/..."
                value={project.link}
                onChange={(e) =>
                  setData((prev) => ({
                    ...prev,
                    projects: prev.projects.map((p) =>
                      p.id === project.id ? { ...p, link: e.target.value } : p
                    ),
                  }))
                }
              />
            </div>
            <Input
              label="Brief description"
              placeholder="What you built and technologies used..."
              value={project.summary}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  projects: prev.projects.map((p) =>
                    p.id === project.id ? { ...p, summary: e.target.value } : p
                  ),
                }))
              }
            />
          </Card>
        ))}
      </div>

      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-foreground">Certifications (optional)</p>
          <Button type="button" variant="outline" size="sm" onClick={addCert}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add certification
          </Button>
        </div>

        {data.certifications.map((cert) => (
          <Card key={cert.id} className="grid grid-cols-1 gap-3 bg-secondary p-4 sm:grid-cols-3">
            <Input
              label="Certification name"
              placeholder="AWS Certified Developer"
              value={cert.name}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  certifications: prev.certifications.map((c) =>
                    c.id === cert.id ? { ...c, name: e.target.value } : c
                  ),
                }))
              }
            />
            <Input
              label="Issuer"
              placeholder="Amazon Web Services"
              value={cert.issuer}
              onChange={(e) =>
                setData((prev) => ({
                  ...prev,
                  certifications: prev.certifications.map((c) =>
                    c.id === cert.id ? { ...c, issuer: e.target.value } : c
                  ),
                }))
              }
            />
            <div className="flex items-end gap-2">
              <Input
                label="Year"
                placeholder="2025"
                value={cert.year}
                onChange={(e) =>
                  setData((prev) => ({
                    ...prev,
                    certifications: prev.certifications.map((c) =>
                      c.id === cert.id ? { ...c, year: e.target.value } : c
                    ),
                  }))
                }
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Remove certification"
                onClick={() =>
                  setData((prev) => ({
                    ...prev,
                    certifications: prev.certifications.filter((c) => c.id !== cert.id),
                  }))
                }
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function StepJobPreferences({ data, setData, errors }: StepProps) {
  const [roleDraft, setRoleDraft] = React.useState("");
  const [locationDraft, setLocationDraft] = React.useState("");

  const toggleArrangement = (option: WorkArrangementOption) => {
    setData((prev) => {
      const exists = prev.preferences.arrangements.includes(option);
      const next = exists
        ? prev.preferences.arrangements.filter((item) => item !== option)
        : [...prev.preferences.arrangements, option];
      return {
        ...prev,
        preferences: { ...prev.preferences, arrangements: next },
      };
    });
  };

  const addRole = () => {
    const trimmed = roleDraft.trim();
    if (!trimmed || data.preferences.preferredRoles.includes(trimmed)) return;
    setData((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        preferredRoles: [...prev.preferences.preferredRoles, trimmed],
      },
    }));
    setRoleDraft("");
  };

  const addLocation = () => {
    const trimmed = locationDraft.trim();
    if (!trimmed || data.preferences.preferredLocations.includes(trimmed)) return;
    setData((prev) => ({
      ...prev,
      preferences: {
        ...prev.preferences,
        preferredLocations: [...prev.preferences.preferredLocations, trimmed],
      },
    }));
    setLocationDraft("");
  };

  return (
    <div className="space-y-5">
      <div className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Preferred job roles *"
              placeholder="e.g. Full-Stack Engineer, AI Engineer"
              value={roleDraft}
              error={errors.preferredRoles}
              onChange={(e) => setRoleDraft(e.target.value)}
            />
          </div>
          <Button type="button" variant="secondary" disabled={!roleDraft.trim()} onClick={addRole}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add role
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.preferences.preferredRoles.map((role) => (
            <Badge key={role} variant="accent" className="pr-1.5">
              <span>{role}</span>
              <button
                type="button"
                aria-label={`Remove ${role}`}
                onClick={() =>
                  setData((prev) => ({
                    ...prev,
                    preferences: {
                      ...prev.preferences,
                      preferredRoles: prev.preferences.preferredRoles.filter((r) => r !== role),
                    },
                  }))
                }
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Preferred locations (optional)"
              placeholder="e.g. Bengaluru, Remote India, Europe"
              value={locationDraft}
              onChange={(e) => setLocationDraft(e.target.value)}
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            disabled={!locationDraft.trim()}
            onClick={addLocation}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add location
          </Button>
        </div>
        <div className="flex flex-wrap gap-2">
          {data.preferences.preferredLocations.map((loc) => (
            <Badge key={loc} variant="neutral" className="pr-1.5">
              <span>{loc}</span>
              <button
                type="button"
                aria-label={`Remove ${loc}`}
                onClick={() =>
                  setData((prev) => ({
                    ...prev,
                    preferences: {
                      ...prev.preferences,
                      preferredLocations: prev.preferences.preferredLocations.filter(
                        (l) => l !== loc
                      ),
                    },
                  }))
                }
              >
                <X className="h-3 w-3" />
              </button>
            </Badge>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium text-foreground-secondary">Work arrangement *</p>
        {errors.arrangements && <p className="text-xs text-status-error">{errors.arrangements}</p>}
        <div className="flex flex-wrap gap-2.5">
          {(["Remote", "Hybrid", "Onsite"] as const).map((option) => {
            const active = data.preferences.arrangements.includes(option);
            return (
              <button
                key={option}
                type="button"
                aria-pressed={active}
                onClick={() => toggleArrangement(option)}
                className={`rounded-md border px-4 py-2 text-xs font-medium transition-colors ${
                  active
                    ? "border-active bg-accent-primary text-accent-foreground"
                    : "border-border bg-secondary text-foreground-secondary hover:text-foreground"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      <Input
        label="Expected compensation range (optional)"
        placeholder="e.g. 24–32 LPA or $140k–$170k"
        value={data.preferences.expectedCompensation}
        onChange={(e) =>
          setData((prev) => ({
            ...prev,
            preferences: { ...prev.preferences, expectedCompensation: e.target.value },
          }))
        }
      />
    </div>
  );
}

export function StepDocumentUpload({ data, setData }: StepProps) {
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = React.useState<StagedDocument["category"]>("Resume");

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const staged: StagedDocument[] = Array.from(fileList).map((file, idx) => ({
      id: `doc-${Date.now()}-${idx}`,
      fileName: file.name,
      sizeLabel: `${Math.max(1, Math.round(file.size / 1024))} KB`,
      category,
    }));
    setData((prev) => ({
      ...prev,
      stagedDocuments: [...prev.stagedDocuments, ...staged],
    }));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-foreground-secondary">
          Select supporting documents to stage for review (optional).
        </p>
        <div className="flex gap-1.5">
          {(["Resume", "Certificate", "Education"] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                category === cat
                  ? "bg-accent-primary text-accent-foreground"
                  : "bg-secondary text-foreground-secondary"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      <div
        onClick={() => inputRef.current?.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          handleFiles(e.dataTransfer.files);
        }}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-active/60 bg-secondary px-6 py-10 text-center transition-colors hover:bg-elevated"
      >
        <UploadCloud className="h-8 w-8 text-accent-secondary" aria-hidden="true" />
        <p className="mt-3 text-sm font-medium text-foreground">
          Drop PDF, DOCX, or image files here, or click to select
        </p>
        <p className="mt-1 text-xs text-foreground-muted">
          Preview only: selected filenames stay in temporary UI state and are not uploaded or stored
          yet.
        </p>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.docx,.png,.jpg,.jpeg"
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
      </div>

      {data.stagedDocuments.length > 0 && (
        <div className="space-y-2">
          {data.stagedDocuments.map((doc) => (
            <div
              key={doc.id}
              className="flex items-center justify-between rounded-md border border-border bg-secondary px-3 py-2.5 text-xs"
            >
              <div className="flex items-center gap-2.5">
                <FileText className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                <div>
                  <p className="font-medium text-foreground">{doc.fileName}</p>
                  <p className="text-[11px] text-foreground-muted">
                    {doc.category} • {doc.sizeLabel} • Staged locally
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Remove ${doc.fileName}`}
                onClick={() =>
                  setData((prev) => ({
                    ...prev,
                    stagedDocuments: prev.stagedDocuments.filter((d) => d.id !== doc.id),
                  }))
                }
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
