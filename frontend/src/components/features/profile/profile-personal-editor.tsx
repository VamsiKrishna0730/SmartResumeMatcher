"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Check, Plus, RotateCcw, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { ProfilePersonalInfo } from "@/lib/career/types";

const personalSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required."),
  lastName: z.string().trim().min(1, "Last name is required."),
  preferredName: z.string().trim().optional().default(""),
  email: z.string().trim().email("Enter a valid email address."),
  phone: z.string().trim().optional().default(""),
  country: z.string().trim().min(1, "Country is required."),
  stateProvince: z.string().trim().optional().default(""),
  city: z.string().trim().min(1, "City is required."),
  postalCode: z.string().trim().optional().default(""),
  headline: z.string().trim().min(2, "Professional headline is required."),
  summary: z.string().trim().optional().default(""),
  workAuthorization: z.string().trim().optional().default(""),
});

type PersonalFormValues = z.infer<typeof personalSchema>;

interface ProfilePersonalEditorProps {
  personal: ProfilePersonalInfo;
  onSave: (updated: ProfilePersonalInfo) => void;
  disabled?: boolean;
}

export function ProfilePersonalEditor({
  personal,
  onSave,
  disabled = false,
}: ProfilePersonalEditorProps) {
  const [languages, setLanguages] = React.useState<string[]>(personal.languages);
  const [languageDraft, setLanguageDraft] = React.useState("");

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = useForm<PersonalFormValues>({
    resolver: zodResolver(personalSchema),
    defaultValues: personal,
  });

  React.useEffect(() => {
    reset(personal);
    setLanguages(personal.languages);
  }, [personal, reset]);

  const languagesChanged = JSON.stringify(languages) !== JSON.stringify(personal.languages);
  const hasUnsavedChanges = isDirty || languagesChanged;

  const onSubmit = (values: PersonalFormValues) => {
    onSave({
      ...values,
      preferredName: values.preferredName ?? "",
      phone: values.phone ?? "",
      stateProvince: values.stateProvince ?? "",
      postalCode: values.postalCode ?? "",
      summary: values.summary ?? "",
      workAuthorization: values.workAuthorization ?? "",
      languages,
    });
    reset(values);
  };

  const handleRestore = () => {
    reset(personal);
    setLanguages(personal.languages);
  };

  const addLanguage = () => {
    const trimmed = languageDraft.trim();
    if (!trimmed || languages.includes(trimmed)) return;
    setLanguages((prev) => [...prev, trimmed]);
    setLanguageDraft("");
  };

  return (
    <Card id="personal" className="p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <h2 className="font-display text-lg font-semibold text-foreground">Personal Details</h2>
          <p className="text-xs text-foreground-secondary">
            Core identity, location, summary, languages, and work authorization.
          </p>
        </div>

        {hasUnsavedChanges && (
          <Badge variant="warning">
            <AlertTriangle className="h-3 w-3" aria-hidden="true" />
            Unsaved changes
          </Badge>
        )}
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="mt-5 space-y-4" noValidate>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="First name *"
            disabled={disabled}
            error={errors.firstName?.message}
            {...register("firstName")}
          />
          <Input
            label="Last name *"
            disabled={disabled}
            error={errors.lastName?.message}
            {...register("lastName")}
          />
          <Input
            label="Preferred name (optional)"
            disabled={disabled}
            {...register("preferredName")}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Email address *"
            type="email"
            disabled={disabled}
            error={errors.email?.message}
            {...register("email")}
          />
          <Input label="Phone number (optional)" disabled={disabled} {...register("phone")} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Input
            label="Country *"
            disabled={disabled}
            error={errors.country?.message}
            {...register("country")}
          />
          <Input label="State / Province" disabled={disabled} {...register("stateProvince")} />
          <Input
            label="City *"
            disabled={disabled}
            error={errors.city?.message}
            {...register("city")}
          />
          <Input label="Postal code" disabled={disabled} {...register("postalCode")} />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Professional headline *"
            disabled={disabled}
            error={errors.headline?.message}
            {...register("headline")}
          />
          <Input
            label="Work authorization"
            placeholder="e.g. Authorized to work in India"
            disabled={disabled}
            {...register("workAuthorization")}
          />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="profile-summary"
            className="block text-xs font-medium text-foreground-secondary"
          >
            Professional summary (optional)
          </label>
          <textarea
            id="profile-summary"
            rows={3}
            disabled={disabled}
            placeholder="Summarize your verified domain strengths and focus..."
            className="w-full rounded-md border border-border bg-card px-3 py-2 text-sm text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none disabled:opacity-50"
            {...register("summary")}
          />
        </div>

        <div className="space-y-2">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Languages (optional)"
                placeholder="Add a language (e.g. English)"
                value={languageDraft}
                disabled={disabled}
                onChange={(e) => setLanguageDraft(e.target.value)}
              />
            </div>
            <Button
              type="button"
              variant="secondary"
              disabled={disabled || !languageDraft.trim()}
              onClick={addLanguage}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add language
            </Button>
          </div>

          {languages.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {languages.map((lang) => (
                <Badge key={lang} variant="neutral" className="pr-1.5">
                  <span>{lang}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Remove ${lang}`}
                    onClick={() => setLanguages((prev) => prev.filter((item) => item !== lang))}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p className="text-[11px] text-foreground-muted">
            Updates remain in temporary development session state only.
          </p>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || !hasUnsavedChanges}
              onClick={handleRestore}
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Cancel &amp; Restore
            </Button>
            <Button type="submit" size="sm" disabled={disabled || !hasUnsavedChanges}>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              Save Personal Details
            </Button>
          </div>
        </div>
      </form>
    </Card>
  );
}
