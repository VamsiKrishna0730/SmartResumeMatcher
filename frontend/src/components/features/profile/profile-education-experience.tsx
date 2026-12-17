"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  ArrowDown,
  ArrowUp,
  Briefcase,
  ChevronDown,
  ChevronUp,
  FileText,
  GraduationCap,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckboxField } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { calculateNonOverlappingExperienceMonths } from "@/lib/career/completeness";
import type {
  CandidateTrack,
  EducationRecord,
  EmploymentTypeOption,
  ExperienceRecord,
} from "@/lib/career/types";

const educationSchema = z
  .object({
    institution: z.string().trim().min(1, "Institution is required."),
    university: z.string().trim().optional().default(""),
    degree: z.string().trim().min(1, "Degree is required."),
    specialization: z.string().trim().optional().default(""),
    startDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}$/, "Use YYYY-MM format."),
    endDate: z.string().trim().optional().default(""),
    currentlyStudying: z.boolean().default(false),
    gradeOrGpa: z.string().trim().optional().default(""),
    location: z.string().trim().optional().default(""),
    courseworkText: z.string().trim().optional().default(""),
  })
  .refine((data) => data.currentlyStudying || /^\d{4}-\d{2}$/.test(data.endDate ?? ""), {
    message: "Provide an end date (YYYY-MM) or check Currently studying.",
    path: ["endDate"],
  })
  .refine((data) => data.currentlyStudying || !data.endDate || data.endDate >= data.startDate, {
    message: "End date must be on or after start date.",
    path: ["endDate"],
  });

type EducationFormValues = z.infer<typeof educationSchema>;

const experienceSchema = z
  .object({
    employmentType: z.enum([
      "Full-time",
      "Part-time",
      "Contract",
      "Internship",
      "Freelance",
      "Volunteer",
    ]),
    companyName: z.string().trim().min(1, "Company name is required."),
    jobTitle: z.string().trim().min(1, "Job title is required."),
    location: z.string().trim().optional().default(""),
    startDate: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}$/, "Use YYYY-MM format."),
    endDate: z.string().trim().optional().default(""),
    currentlyWorking: z.boolean().default(false),
    responsibilitiesText: z.string().trim().optional().default(""),
    achievementsText: z.string().trim().optional().default(""),
    technologiesText: z.string().trim().optional().default(""),
  })
  .refine((data) => data.currentlyWorking || /^\d{4}-\d{2}$/.test(data.endDate ?? ""), {
    message: "Provide an end date (YYYY-MM) or check Currently working.",
    path: ["endDate"],
  })
  .refine((data) => data.currentlyWorking || !data.endDate || data.endDate >= data.startDate, {
    message: "End date must be on or after start date.",
    path: ["endDate"],
  });

type ExperienceFormValues = z.infer<typeof experienceSchema>;

interface EducationSectionProps {
  records: EducationRecord[];
  onChange: (records: EducationRecord[]) => void;
  disabled?: boolean;
}

export function ProfileEducationSection({
  records,
  onChange,
  disabled = false,
}: EducationSectionProps) {
  const [expandedIds, setExpandedIds] = React.useState<Set<string>>(
    () => new Set(records.map((r) => r.id))
  );
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EducationFormValues>({
    resolver: zodResolver(educationSchema),
    defaultValues: {
      institution: "",
      university: "",
      degree: "",
      specialization: "",
      startDate: "2021-08",
      endDate: "2025-05",
      currentlyStudying: false,
      gradeOrGpa: "",
      location: "",
      courseworkText: "",
    },
  });

  const currentlyStudying = watch("currentlyStudying");

  const openAdd = () => {
    setEditingId(null);
    reset({
      institution: "",
      university: "",
      degree: "",
      specialization: "",
      startDate: "2021-08",
      endDate: "2025-05",
      currentlyStudying: false,
      gradeOrGpa: "",
      location: "",
      courseworkText: "",
    });
    setDrawerOpen(true);
  };

  const openEdit = (record: EducationRecord) => {
    setEditingId(record.id);
    reset({
      institution: record.institution,
      university: record.university,
      degree: record.degree,
      specialization: record.specialization,
      startDate: record.startDate,
      endDate: record.endDate,
      currentlyStudying: record.currentlyStudying,
      gradeOrGpa: record.gradeOrGpa,
      location: record.location,
      courseworkText: record.coursework.join(", "),
    });
    setDrawerOpen(true);
  };

  const onSubmit = (values: EducationFormValues) => {
    const existing = editingId ? records.find((r) => r.id === editingId) : null;
    const nextRecord: EducationRecord = {
      id: editingId ?? `edu-${Date.now()}`,
      institution: values.institution,
      university: values.university ?? "",
      degree: values.degree,
      specialization: values.specialization ?? "",
      startDate: values.startDate,
      endDate: values.currentlyStudying ? "" : (values.endDate ?? ""),
      currentlyStudying: values.currentlyStudying,
      gradeOrGpa: values.gradeOrGpa ?? "",
      location: values.location ?? "",
      coursework: (values.courseworkText ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      supportingDocumentId: existing?.supportingDocumentId ?? null,
    };

    if (editingId) {
      onChange(records.map((r) => (r.id === editingId ? nextRecord : r)));
    } else {
      onChange([nextRecord, ...records]);
      setExpandedIds((prev) => new Set(prev).add(nextRecord.id));
    }
    setDrawerOpen(false);
  };

  const moveRecord = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= records.length) return;
    const copy = [...records];
    const [item] = copy.splice(index, 1);
    copy.splice(target, 0, item!);
    onChange(copy);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  return (
    <Card id="education" className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">Education</h2>
          <p className="text-xs text-foreground-secondary">
            Chronological education timeline with coursework and supporting transcripts.
          </p>
        </div>
        <Button type="button" size="sm" disabled={disabled} onClick={openAdd}>
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Add Education
        </Button>
      </div>

      <div className="mt-5 space-y-4">
        {records.length === 0 ? (
          <EmptyState
            icon={GraduationCap}
            title="No education records added"
            description="Add your academic degrees, coursework, and supporting transcripts."
            actionLabel="Add Education"
            onAction={openAdd}
          />
        ) : (
          <ol className="relative space-y-4 border-l border-border pl-5">
            {records.map((item, idx) => {
              const expanded = expandedIds.has(item.id);
              return (
                <li key={item.id} className="relative">
                  <span
                    aria-hidden="true"
                    className="absolute -left-[25px] top-4 h-2.5 w-2.5 rounded-full border-2 border-accent-secondary bg-card"
                  />
                  <div className="rounded-lg border border-border bg-secondary/70 p-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-sm font-semibold text-foreground">
                            {item.degree}
                            {item.specialization ? ` in ${item.specialization}` : ""}
                          </h3>
                          <Badge variant="neutral" className="font-mono text-[11px]">
                            {item.startDate} – {item.currentlyStudying ? "Present" : item.endDate}
                          </Badge>
                        </div>
                        <p className="text-xs text-foreground-secondary">
                          {item.institution}
                          {item.university ? ` (${item.university})` : ""}
                          {item.location ? ` • ${item.location}` : ""}
                        </p>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={disabled || idx === 0}
                          aria-label={`Move ${item.degree} up`}
                          onClick={() => moveRecord(idx, -1)}
                          className="h-8 w-8"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={disabled || idx === records.length - 1}
                          aria-label={`Move ${item.degree} down`}
                          onClick={() => moveRecord(idx, 1)}
                          className="h-8 w-8"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={disabled}
                          aria-label={`Edit ${item.degree}`}
                          onClick={() => openEdit(item)}
                          className="h-8 w-8"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          disabled={disabled}
                          aria-label={`Remove ${item.degree}`}
                          onClick={() => setConfirmDeleteId(item.id)}
                          className="h-8 w-8 text-status-error"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          type="button"
                          size="icon"
                          variant="ghost"
                          aria-label={expanded ? "Collapse details" : "Expand details"}
                          onClick={() => toggleExpand(item.id)}
                          className="h-8 w-8"
                        >
                          {expanded ? (
                            <ChevronUp className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      </div>
                    </div>

                    {expanded && (
                      <div className="mt-3 space-y-2 border-t border-border pt-3 text-xs">
                        {item.gradeOrGpa && (
                          <p className="text-foreground-secondary">
                            Grade / GPA:{" "}
                            <span className="font-mono text-foreground">{item.gradeOrGpa}</span>
                          </p>
                        )}
                        {item.coursework.length > 0 && (
                          <div className="flex flex-wrap gap-1.5">
                            {item.coursework.map((course) => (
                              <Badge key={course} variant="neutral">
                                {course}
                              </Badge>
                            ))}
                          </div>
                        )}
                        {item.supportingDocumentId && (
                          <Link
                            href={`/documents?doc=${item.supportingDocumentId}`}
                            className="inline-flex items-center gap-1.5 font-medium text-accent-secondary hover:underline"
                          >
                            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                            View supporting transcript
                          </Link>
                        )}
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-modal flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Edit education record"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-elevated">
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="font-display text-lg font-semibold text-foreground">
                {editingId ? "Edit Education" : "Add Education"}
              </h3>
              <button
                type="button"
                aria-label="Close education drawer"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="flex-1 space-y-4 overflow-y-auto p-5"
              noValidate
            >
              <Input
                label="Institution *"
                error={errors.institution?.message}
                {...register("institution")}
              />
              <Input label="University (optional)" {...register("university")} />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Degree *" error={errors.degree?.message} {...register("degree")} />
                <Input label="Specialization" {...register("specialization")} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Start date (YYYY-MM) *"
                  error={errors.startDate?.message}
                  {...register("startDate")}
                />
                <Input
                  label="End date (YYYY-MM)"
                  disabled={currentlyStudying}
                  error={errors.endDate?.message}
                  {...register("endDate")}
                />
              </div>
              <CheckboxField
                checked={currentlyStudying}
                onCheckedChange={(checked) => setValue("currentlyStudying", checked)}
                label="Currently studying here"
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input label="Grade or GPA" {...register("gradeOrGpa")} />
                <Input label="Location" {...register("location")} />
              </div>
              <Input
                label="Relevant coursework (comma-separated)"
                placeholder="Distributed Systems, Databases"
                {...register("courseworkText")}
              />
              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button type="button" variant="outline" onClick={() => setDrawerOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Education</Button>
              </div>
            </form>
          </aside>
        </div>
      )}

      <Dialog open={Boolean(confirmDeleteId)} onOpenChange={() => setConfirmDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove education record?</DialogTitle>
            <DialogDescription>
              This removes the record from your temporary profile session state.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onChange(records.filter((r) => r.id !== confirmDeleteId));
                setConfirmDeleteId(null);
              }}
            >
              Remove
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

interface ExperienceSectionProps {
  track: CandidateTrack;
  onTrackChange: (track: CandidateTrack) => void;
  records: ExperienceRecord[];
  onChange: (records: ExperienceRecord[]) => void;
  disabled?: boolean;
}

export function ProfileExperienceSection({
  track,
  onTrackChange,
  records,
  onChange,
  disabled = false,
}: ExperienceSectionProps) {
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [editingId, setEditingId] = React.useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = React.useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ExperienceFormValues>({
    resolver: zodResolver(experienceSchema),
    defaultValues: {
      employmentType: "Full-time",
      companyName: "",
      jobTitle: "",
      location: "",
      startDate: "2024-01",
      endDate: "2025-01",
      currentlyWorking: false,
      responsibilitiesText: "",
      achievementsText: "",
      technologiesText: "",
    },
  });

  const currentlyWorking = watch("currentlyWorking");
  const totalNonOverlappingMonths = calculateNonOverlappingExperienceMonths(records);
  const yearsLabel =
    totalNonOverlappingMonths >= 12
      ? `${(totalNonOverlappingMonths / 12).toFixed(1)} yrs`
      : `${totalNonOverlappingMonths} mos`;

  const openAdd = () => {
    setEditingId(null);
    reset({
      employmentType: track === "fresher" ? "Internship" : "Full-time",
      companyName: "",
      jobTitle: "",
      location: "",
      startDate: "2024-01",
      endDate: "2025-01",
      currentlyWorking: false,
      responsibilitiesText: "",
      achievementsText: "",
      technologiesText: "",
    });
    setDrawerOpen(true);
  };

  const openEdit = (record: ExperienceRecord) => {
    setEditingId(record.id);
    reset({
      employmentType: record.employmentType,
      companyName: record.companyName,
      jobTitle: record.jobTitle,
      location: record.location,
      startDate: record.startDate,
      endDate: record.endDate,
      currentlyWorking: record.currentlyWorking,
      responsibilitiesText: record.responsibilities.join("\n"),
      achievementsText: record.achievements.join("\n"),
      technologiesText: record.technologies.join(", "),
    });
    setDrawerOpen(true);
  };

  const onSubmit = (values: ExperienceFormValues) => {
    const existing = editingId ? records.find((r) => r.id === editingId) : null;
    const nextRecord: ExperienceRecord = {
      id: editingId ?? `exp-${Date.now()}`,
      employmentType: values.employmentType as EmploymentTypeOption,
      companyName: values.companyName,
      jobTitle: values.jobTitle,
      location: values.location ?? "",
      startDate: values.startDate,
      endDate: values.currentlyWorking ? "" : (values.endDate ?? ""),
      currentlyWorking: values.currentlyWorking,
      responsibilities: (values.responsibilitiesText ?? "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      achievements: (values.achievementsText ?? "")
        .split("\n")
        .map((s) => s.trim())
        .filter(Boolean),
      technologies: (values.technologiesText ?? "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      supportingDocumentId: existing?.supportingDocumentId ?? null,
    };

    if (editingId) {
      onChange(records.map((r) => (r.id === editingId ? nextRecord : r)));
    } else {
      onChange([nextRecord, ...records]);
    }
    setDrawerOpen(false);
  };

  return (
    <Card id="experience" className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-semibold text-foreground">
              Professional Experience
            </h2>
            {records.length > 0 && (
              <Badge variant="accent" className="font-mono text-[11px]">
                {yearsLabel} (non-overlapping)
              </Badge>
            )}
          </div>
          <p className="text-xs text-foreground-secondary">
            Categorizes full-time, internship, freelance, and volunteer roles cleanly without
            double-counting overlapping dates or converting academic projects into jobs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-md border border-border bg-secondary p-0.5 text-xs">
            {(["experienced", "fresher"] as const).map((option) => (
              <button
                key={option}
                type="button"
                disabled={disabled}
                onClick={() => onTrackChange(option)}
                className={`rounded px-2.5 py-1 font-medium capitalize ${
                  track === option
                    ? "bg-card text-foreground shadow-card"
                    : "text-foreground-muted hover:text-foreground"
                }`}
              >
                {option}
              </button>
            ))}
          </div>
          <Button type="button" size="sm" disabled={disabled} onClick={openAdd}>
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Experience
          </Button>
        </div>
      </div>

      <div className="mt-5 space-y-4">
        {records.length === 0 ? (
          <EmptyState
            icon={Briefcase}
            title={
              track === "fresher"
                ? "Fresher track active — no employment required"
                : "No work experience added yet"
            }
            description={
              track === "fresher"
                ? "Freshers are not penalized for lacking formal employment. Add internships, freelance work, or volunteer experience optionally."
                : "Add verified full-time, contract, or internship experience."
            }
            actionLabel="Add Experience"
            onAction={openAdd}
          />
        ) : (
          records.map((item) => (
            <div key={item.id} className="rounded-lg border border-border bg-secondary/70 p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display text-sm font-semibold text-foreground">
                      {item.jobTitle}
                    </h3>
                    <Badge variant="info">{item.employmentType}</Badge>
                    <Badge variant="neutral" className="font-mono text-[11px]">
                      {item.startDate} – {item.currentlyWorking ? "Present" : item.endDate}
                    </Badge>
                  </div>
                  <p className="text-xs text-foreground-secondary">
                    {item.companyName}
                    {item.location ? ` • ${item.location}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={disabled}
                    aria-label={`Edit ${item.jobTitle}`}
                    onClick={() => openEdit(item)}
                    className="h-8 w-8"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    disabled={disabled}
                    aria-label={`Remove ${item.jobTitle}`}
                    onClick={() => setConfirmDeleteId(item.id)}
                    className="h-8 w-8 text-status-error"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {item.responsibilities.length > 0 && (
                <ul className="mt-3 list-disc space-y-1 pl-4 text-xs text-foreground-secondary">
                  {item.responsibilities.map((resp) => (
                    <li key={resp}>{resp}</li>
                  ))}
                </ul>
              )}

              {item.technologies.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {item.technologies.map((tech) => (
                    <Badge key={tech} variant="neutral">
                      {tech}
                    </Badge>
                  ))}
                </div>
              )}

              {item.supportingDocumentId && (
                <div className="mt-3 border-t border-border pt-2.5">
                  <Link
                    href={`/documents?doc=${item.supportingDocumentId}`}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-accent-secondary hover:underline"
                  >
                    <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                    View supporting document
                  </Link>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {drawerOpen && (
        <div
          className="fixed inset-0 z-modal flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="Edit experience record"
        >
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-elevated">
            <div className="flex items-center justify-between border-b border-border p-5">
              <h3 className="font-display text-lg font-semibold text-foreground">
                {editingId ? "Edit Experience" : "Add Experience"}
              </h3>
              <button
                type="button"
                aria-label="Close experience drawer"
                onClick={() => setDrawerOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-foreground-muted hover:bg-elevated"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form
              onSubmit={handleSubmit(onSubmit)}
              className="flex-1 space-y-4 overflow-y-auto p-5"
              noValidate
            >
              <div className="space-y-1.5">
                <label
                  htmlFor="exp-type"
                  className="block text-xs font-medium text-foreground-secondary"
                >
                  Employment type
                </label>
                <select
                  id="exp-type"
                  className="h-10 w-full rounded-md border border-border bg-card px-3 text-sm text-foreground"
                  {...register("employmentType")}
                >
                  {(
                    [
                      "Full-time",
                      "Part-time",
                      "Contract",
                      "Internship",
                      "Freelance",
                      "Volunteer",
                    ] as const
                  ).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>
              <Input
                label="Job title *"
                error={errors.jobTitle?.message}
                {...register("jobTitle")}
              />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Company name *"
                  error={errors.companyName?.message}
                  {...register("companyName")}
                />
                <Input label="Location" {...register("location")} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <Input
                  label="Start date (YYYY-MM) *"
                  error={errors.startDate?.message}
                  {...register("startDate")}
                />
                <Input
                  label="End date (YYYY-MM)"
                  disabled={currentlyWorking}
                  error={errors.endDate?.message}
                  {...register("endDate")}
                />
              </div>
              <CheckboxField
                checked={currentlyWorking}
                onCheckedChange={(checked) => setValue("currentlyWorking", checked)}
                label="Currently working in this role"
              />
              <div className="space-y-1.5">
                <label
                  htmlFor="exp-resp"
                  className="block text-xs font-medium text-foreground-secondary"
                >
                  Responsibilities (one per line)
                </label>
                <textarea
                  id="exp-resp"
                  rows={3}
                  className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground"
                  {...register("responsibilitiesText")}
                />
              </div>
              <Input
                label="Technologies (comma-separated)"
                placeholder="TypeScript, Next.js, FastAPI"
                {...register("technologiesText")}
              />
              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button type="button" variant="outline" onClick={() => setDrawerOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit">Save Experience</Button>
              </div>
            </form>
          </aside>
        </div>
      )}

      <Dialog open={Boolean(confirmDeleteId)} onOpenChange={() => setConfirmDeleteId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Remove experience record?</DialogTitle>
            <DialogDescription>
              This removes the role from temporary profile session state.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirmDeleteId(null)}>
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                onChange(records.filter((r) => r.id !== confirmDeleteId));
                setConfirmDeleteId(null);
              }}
            >
              Remove
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
