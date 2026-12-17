"use client";

import * as React from "react";
import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import { Check } from "lucide-react";

import { cn } from "@/lib/utils";

interface CheckboxFieldProps {
  id?: string;
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  label?: string;
  description?: string;
  disabled?: boolean;
  className?: string;
}

export function CheckboxField({
  id,
  checked,
  onCheckedChange,
  label,
  description,
  disabled = false,
  className,
}: CheckboxFieldProps) {
  const generatedId = React.useId();
  const fieldId = id ?? generatedId;

  return (
    <div className={cn("flex items-start gap-2.5", className)}>
      <CheckboxPrimitive.Root
        id={fieldId}
        checked={checked}
        aria-label={label}
        onCheckedChange={(state) => onCheckedChange?.(state === true)}
        disabled={disabled}
        className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border border-border bg-card text-accent-foreground transition-colors data-[state=checked]:border-accent-primary data-[state=checked]:bg-accent-primary disabled:cursor-not-allowed disabled:opacity-50"
      >
        <CheckboxPrimitive.Indicator>
          <Check className="h-3 w-3" strokeWidth={2.5} />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {(label || description) && (
        <div className="space-y-0.5 leading-tight">
          {label && (
            <label htmlFor={fieldId} className="cursor-pointer text-sm font-medium text-foreground">
              {label}
            </label>
          )}
          {description && <p className="text-xs text-foreground-muted">{description}</p>}
        </div>
      )}
    </div>
  );
}
