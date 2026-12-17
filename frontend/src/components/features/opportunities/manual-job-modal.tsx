"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { FilePlus2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { useOpportunitySession } from "@/components/features/opportunities/opportunity-session-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/ui/toast";

const manualJobSchema = z.object({
  jobTitle: z.string().trim().min(2, "Job title is required."),
  companyName: z.string().trim().min(2, "Company name is required."),
  location: z.string().trim().optional().default(""),
  workArrangement: z.enum(["Remote", "Hybrid", "Onsite"]),
  employmentType: z.enum(["Full-time", "Part-time", "Contract", "Internship"]),
  applicationUrl: z
    .string()
    .trim()
    .refine(
      (val) => !val || /^https?:\/\/.+/.test(val),
      "Enter a valid http(s) URL or leave empty."
    )
    .optional()
    .default(""),
  description: z.string().trim().min(20, "Paste at least 20 characters of the job description."),
  notes: z.string().trim().optional().default(""),
});

type ManualJobFormValues = z.infer<typeof manualJobSchema>;

interface ManualJobModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (jobId: string) => void;
}

export function ManualJobModal({ open, onClose, onCreated }: ManualJobModalProps) {
  const { notify } = useToast();
  const { addManualJob } = useOpportunitySession();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ManualJobFormValues>({
    resolver: zodResolver(manualJobSchema),
    defaultValues: {
      jobTitle: "",
      companyName: "",
      location: "",
      workArrangement: "Remote",
      employmentType: "Full-time",
      applicationUrl: "",
      description: "",
      notes: "",
    },
  });

  const onSubmit = (values: ManualJobFormValues) => {
    const created = addManualJob({
      jobTitle: values.jobTitle,
      companyName: values.companyName,
      location: values.location ?? "",
      workArrangement: values.workArrangement,
      employmentType: values.employmentType,
      applicationUrl: values.applicationUrl ?? "",
      description: values.description,
      notes: values.notes ?? "",
    });
    notify({
      tone: "success",
      title: "Manual job entry added",
      description: `${created.jobTitle} staged in temporary session state for future AI analysis.`,
    });
    reset();
    onClose();
    onCreated?.(created.id);
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="accent">
              <FilePlus2 className="h-3 w-3" aria-hidden="true" />
              Manual Job Description
            </Badge>
            <Badge variant="neutral">AI Analysis Integration Pending</Badge>
          </div>
          <DialogTitle>Add Job Description Manually</DialogTitle>
          <DialogDescription>
            Paste an opportunity from any external posting or referral. Saved temporarily in session
            state; automated skill extraction activates once AI providers are connected.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Input
              label="Job title *"
              placeholder="e.g. Senior Backend Engineer"
              error={errors.jobTitle?.message}
              {...register("jobTitle")}
            />
            <Input
              label="Company name *"
              placeholder="e.g. Horizon Systems"
              error={errors.companyName?.message}
              {...register("companyName")}
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Input
              label="Job location"
              placeholder="e.g. Bengaluru / Remote"
              {...register("location")}
            />
            <div className="space-y-1.5">
              <label
                htmlFor="manual-work-arrangement"
                className="block text-xs font-medium text-foreground-secondary"
              >
                Work arrangement
              </label>
              <select
                id="manual-work-arrangement"
                {...register("workArrangement")}
                className="h-10 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground focus:border-active focus:outline-none"
              >
                <option value="Remote">Remote</option>
                <option value="Hybrid">Hybrid</option>
                <option value="Onsite">Onsite</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="manual-employment-type"
                className="block text-xs font-medium text-foreground-secondary"
              >
                Employment type
              </label>
              <select
                id="manual-employment-type"
                {...register("employmentType")}
                className="h-10 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground focus:border-active focus:outline-none"
              >
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contract">Contract</option>
                <option value="Internship">Internship</option>
              </select>
            </div>
          </div>

          <Input
            label="Application URL (optional)"
            placeholder="https://company.example.com/jobs/123"
            error={errors.applicationUrl?.message}
            {...register("applicationUrl")}
          />

          <div className="space-y-1.5">
            <label
              htmlFor="manual-job-description"
              className="block text-xs font-medium text-foreground-secondary"
            >
              Paste job description *
            </label>
            <textarea
              id="manual-job-description"
              rows={4}
              placeholder="Paste responsibilities, required skills, and qualifications..."
              {...register("description")}
              className="w-full rounded-md border border-border bg-card px-3 py-2 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
            />
            {errors.description && (
              <p className="text-xs text-status-error">{errors.description.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="manual-job-notes"
              className="block text-xs font-medium text-foreground-secondary"
            >
              Candidate notes (optional)
            </label>
            <input
              id="manual-job-notes"
              type="text"
              placeholder="Referral name, target timeline, or role focus..."
              {...register("notes")}
              className="h-10 w-full rounded-md border border-border bg-card px-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-4">
            <Button type="button" size="sm" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              <FilePlus2 className="h-3.5 w-3.5" aria-hidden="true" />
              Save Manual Job
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
