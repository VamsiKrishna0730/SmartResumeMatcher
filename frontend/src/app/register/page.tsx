"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, UserPlus } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { AuthShell } from "@/components/features/auth/auth-shell";
import { getPasswordScore, PasswordStrength } from "@/components/features/auth/password-strength";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckboxField } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name."),
    username: z
      .string()
      .trim()
      .min(3, "Username must be at least 3 characters.")
      .regex(/^[a-zA-Z0-9_]+$/, "Use only letters, numbers, and underscores."),
    email: z.string().trim().email("Enter a valid email address."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .refine((value) => getPasswordScore(value) >= 4, {
        message: "Include uppercase, lowercase, a number, and a special character.",
      }),
    confirmPassword: z.string().min(1, "Confirm your password."),
    acceptTerms: z.boolean().refine((value) => value, {
      message: "You must acknowledge the terms before creating an account.",
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
  const [submitting, setSubmitting] = React.useState(false);
  const [notice, setNotice] = React.useState<string | null>(null);

  const {
    register,
    control,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: "",
      username: "",
      email: "",
      password: "",
      confirmPassword: "",
      acceptTerms: false,
    },
  });

  const passwordValue = watch("password", "");

  const onSubmit = async (values: RegisterFormValues) => {
    setSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 250));
    setSubmitting(false);
    setNotice(
      `Registration inputs validated for ${values.email}. Account creation API is pending integration; no credentials were transmitted or persisted.`
    );
  };

  return (
    <AuthShell
      headline="Start building your persistent career memory."
      description="Create an isolated candidate workspace to verify documents, explore matched opportunities, and validate tailored resumes."
      assistantState={submitting ? "processing" : "idle"}
    >
      <Card className="p-6 sm:p-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Create your MINI account
          </h1>
          <p className="text-sm text-foreground-secondary">
            Set up your credentials to begin candidate onboarding.
          </p>
        </div>

        {notice && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-md border border-active bg-accent-soft p-3 text-xs leading-relaxed text-foreground"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-secondary" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Full name"
              placeholder="Ganesh Rao"
              autoComplete="name"
              error={errors.fullName?.message}
              {...register("fullName")}
            />
            <Input
              label="Username"
              placeholder="ganesh_rao"
              autoComplete="username"
              error={errors.username?.message}
              {...register("username")}
            />
          </div>

          <Input
            label="Email address"
            type="email"
            placeholder="ganesh@example.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />

          <PasswordInput
            label="Password"
            placeholder="Create a strong password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />

          <PasswordStrength password={passwordValue} />

          <PasswordInput
            label="Confirm password"
            placeholder="Re-enter your password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />

          <div className="space-y-1">
            <Controller
              name="acceptTerms"
              control={control}
              render={({ field }) => (
                <CheckboxField
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="I acknowledge MINI data isolation and consent controls"
                  description="External ATS checks occur only with explicit consent."
                />
              )}
            />
            {errors.acceptTerms?.message && (
              <p className="text-xs text-status-error">{errors.acceptTerms.message}</p>
            )}
          </div>

          <Button type="submit" isLoading={submitting} className="h-11 w-full">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Create Account
          </Button>
        </form>

        <div className="mt-6 flex flex-col gap-2 border-t border-border pt-5 text-center text-xs text-foreground-secondary">
          <p>
            Already have an account?{" "}
            <Link href="/login" className="font-medium text-accent-secondary hover:underline">
              Sign in
            </Link>
          </p>
          <p>
            Want to preview candidate setup?{" "}
            <Link href="/onboarding" className="font-medium text-foreground hover:underline">
              Preview Candidate Onboarding
            </Link>
          </p>
        </div>
      </Card>
    </AuthShell>
  );
}
