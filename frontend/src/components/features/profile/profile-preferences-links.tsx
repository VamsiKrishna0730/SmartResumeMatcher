"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Check, ExternalLink, Plus, RotateCcw, X } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import type { JobPreferences, ProfessionalLinks } from "@/lib/career/types";

const optionalUrl = z
  .string()
  .trim()
  .refine((val) => !val || /^https?:\/\/.+/.test(val), "URL must start with http:// or https://");

const linksSchema = z.object({
  linkedin: optionalUrl,
  github: optionalUrl,
  portfolio: optionalUrl,
  website: optionalUrl,
});

type LinksFormValues = z.infer<typeof linksSchema>;

interface PreferencesLinksProps {
  preferences: JobPreferences;
  links: ProfessionalLinks;
  onSavePreferences: (updated: JobPreferences) => void;
  onSaveLinks: (updated: ProfessionalLinks) => void;
  disabled?: boolean;
}

export function ProfilePreferencesAndLinks({
  preferences,
  links,
  onSavePreferences,
  onSaveLinks,
  disabled = false,
}: PreferencesLinksProps) {
  const [roleDraft, setRoleDraft] = React.useState("");
  const [cityDraft, setCityDraft] = React.useState("");
  const [prefState, setPrefState] = React.useState<JobPreferences>(preferences);
  const [extraLabel, setExtraLabel] = React.useState("");
  const [extraUrl, setExtraUrl] = React.useState("");

  React.useEffect(() => {
    setPrefState(preferences);
  }, [preferences]);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<LinksFormValues>({
    resolver: zodResolver(linksSchema),
    defaultValues: {
      linkedin: links.linkedin,
      github: links.github,
      portfolio: links.portfolio,
      website: links.website,
    },
  });

  React.useEffect(() => {
    reset({
      linkedin: links.linkedin,
      github: links.github,
      portfolio: links.portfolio,
      website: links.website,
    });
  }, [links, reset]);

  const watchedLinks = watch();

  const toggleArrangement = (option: JobPreferences["workArrangements"][number]) => {
    const next = prefState.workArrangements.includes(option)
      ? prefState.workArrangements.filter((item) => item !== option)
      : [...prefState.workArrangements, option];
    const updated = { ...prefState, workArrangements: next };
    setPrefState(updated);
    onSavePreferences(updated);
  };

  const toggleEmploymentType = (option: JobPreferences["employmentTypes"][number]) => {
    const next = prefState.employmentTypes.includes(option)
      ? prefState.employmentTypes.filter((item) => item !== option)
      : [...prefState.employmentTypes, option];
    const updated = { ...prefState, employmentTypes: next };
    setPrefState(updated);
    onSavePreferences(updated);
  };

  const onSaveLinksSubmit = (values: LinksFormValues) => {
    onSaveLinks({
      ...links,
      linkedin: values.linkedin,
      github: values.github,
      portfolio: values.portfolio,
      website: values.website,
    });
    reset(values);
  };

  return (
    <div className="space-y-6">
      <Card id="preferences" className="p-6">
        <div className="border-b border-border pb-4">
          <h2 className="font-display text-lg font-semibold text-foreground">Job Preferences</h2>
          <p className="text-xs text-foreground-secondary">
            Roles, industries, locations, work arrangements, compensation expectations, and notice
            period.
          </p>
        </div>

        <div className="mt-5 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Preferred roles"
                  placeholder="Add target role..."
                  value={roleDraft}
                  disabled={disabled}
                  onChange={(e) => setRoleDraft(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                disabled={disabled || !roleDraft.trim()}
                onClick={() => {
                  const updated = {
                    ...prefState,
                    preferredRoles: [...prefState.preferredRoles, roleDraft.trim()],
                  };
                  setPrefState(updated);
                  onSavePreferences(updated);
                  setRoleDraft("");
                }}
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {prefState.preferredRoles.map((role) => (
                <Badge key={role} variant="accent" className="pr-1.5">
                  <span>{role}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Remove ${role}`}
                    onClick={() => {
                      const updated = {
                        ...prefState,
                        preferredRoles: prefState.preferredRoles.filter((r) => r !== role),
                      };
                      setPrefState(updated);
                      onSavePreferences(updated);
                    }}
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
                  label="Preferred cities"
                  placeholder="Add target city..."
                  value={cityDraft}
                  disabled={disabled}
                  onChange={(e) => setCityDraft(e.target.value)}
                />
              </div>
              <Button
                type="button"
                variant="secondary"
                disabled={disabled || !cityDraft.trim()}
                onClick={() => {
                  const updated = {
                    ...prefState,
                    preferredCities: [...prefState.preferredCities, cityDraft.trim()],
                  };
                  setPrefState(updated);
                  onSavePreferences(updated);
                  setCityDraft("");
                }}
              >
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {prefState.preferredCities.map((city) => (
                <Badge key={city} variant="neutral" className="pr-1.5">
                  <span>{city}</span>
                  <button
                    type="button"
                    disabled={disabled}
                    aria-label={`Remove ${city}`}
                    onClick={() => {
                      const updated = {
                        ...prefState,
                        preferredCities: prefState.preferredCities.filter((c) => c !== city),
                      };
                      setPrefState(updated);
                      onSavePreferences(updated);
                    }}
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground-secondary">Work arrangement</p>
              <div className="flex flex-wrap gap-2">
                {(["Remote", "Hybrid", "On-site"] as const).map((opt) => {
                  const active = prefState.workArrangements.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => toggleArrangement(opt)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? "border-active bg-accent-primary text-accent-foreground"
                          : "border-border bg-secondary text-foreground-secondary"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-foreground-secondary">Employment types</p>
              <div className="flex flex-wrap gap-2">
                {(["Full-time", "Part-time", "Contract", "Internship"] as const).map((opt) => {
                  const active = prefState.employmentTypes.includes(opt);
                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => toggleEmploymentType(opt)}
                      className={`rounded-md border px-3 py-1.5 text-xs font-medium ${
                        active
                          ? "border-active bg-accent-primary text-accent-foreground"
                          : "border-border bg-secondary text-foreground-secondary"
                      }`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Input
              label="Salary min"
              value={prefState.salaryMin}
              disabled={disabled}
              onChange={(e) => {
                const updated = { ...prefState, salaryMin: e.target.value };
                setPrefState(updated);
                onSavePreferences(updated);
              }}
            />
            <Input
              label="Salary max"
              value={prefState.salaryMax}
              disabled={disabled}
              onChange={(e) => {
                const updated = { ...prefState, salaryMax: e.target.value };
                setPrefState(updated);
                onSavePreferences(updated);
              }}
            />
            <Input
              label="Currency"
              value={prefState.currency}
              disabled={disabled}
              onChange={(e) => {
                const updated = { ...prefState, currency: e.target.value };
                setPrefState(updated);
                onSavePreferences(updated);
              }}
            />
            <Input
              label="Notice period"
              value={prefState.noticePeriod}
              disabled={disabled}
              onChange={(e) => {
                const updated = { ...prefState, noticePeriod: e.target.value };
                setPrefState(updated);
                onSavePreferences(updated);
              }}
            />
          </div>
        </div>
      </Card>

      <Card id="links" className="p-6">
        <div className="border-b border-border pb-4">
          <h2 className="font-display text-lg font-semibold text-foreground">Professional Links</h2>
          <p className="text-xs text-foreground-secondary">
            Validated external portfolio, code, and professional profile URLs.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSaveLinksSubmit)} className="mt-5 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(
              [
                { name: "linkedin", label: "LinkedIn URL" },
                { name: "github", label: "GitHub URL" },
                { name: "portfolio", label: "Portfolio URL" },
                { name: "website", label: "Personal website URL" },
              ] as const
            ).map((field) => {
              const currentUrl = watchedLinks[field.name];
              return (
                <div key={field.name} className="space-y-1">
                  <Input
                    label={field.label}
                    placeholder="https://..."
                    disabled={disabled}
                    error={errors[field.name]?.message}
                    {...register(field.name)}
                  />
                  {currentUrl && /^https?:\/\/.+/.test(currentUrl) && (
                    <a
                      href={currentUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-accent-secondary hover:underline"
                    >
                      Open link safely
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                  )}
                </div>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-border pt-4 sm:grid-cols-12">
            <div className="sm:col-span-4">
              <Input
                label="Additional link label"
                placeholder="e.g. Technical Blog"
                value={extraLabel}
                disabled={disabled}
                onChange={(e) => setExtraLabel(e.target.value)}
              />
            </div>
            <div className="sm:col-span-6">
              <Input
                label="Additional link URL"
                placeholder="https://..."
                value={extraUrl}
                disabled={disabled}
                onChange={(e) => setExtraUrl(e.target.value)}
              />
            </div>
            <div className="flex items-end sm:col-span-2">
              <Button
                type="button"
                variant="secondary"
                disabled={disabled || !extraLabel.trim() || !/^https?:\/\/.+/.test(extraUrl.trim())}
                onClick={() => {
                  onSaveLinks({
                    ...links,
                    additionalLinks: [
                      ...links.additionalLinks,
                      { id: `lnk-${Date.now()}`, label: extraLabel.trim(), url: extraUrl.trim() },
                    ],
                  });
                  setExtraLabel("");
                  setExtraUrl("");
                }}
                className="w-full"
              >
                Add
              </Button>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || !isDirty}
              onClick={() => reset()}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore
            </Button>
            <Button type="submit" size="sm" disabled={disabled || !isDirty}>
              <Check className="h-3.5 w-3.5" />
              Save Links
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
