"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, CheckCircle2, Info } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AuthShell } from "@/components/features/auth/auth-shell";
import { getPasswordScore, PasswordStrength } from "@/components/features/auth/password-strength";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PasswordInput } from "@/components/ui/password-input";

const resetSchema = z
  .object({
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .refine((value) => getPasswordScore(value) >= 4, {
        message: "Include uppercase, lowercase, a number, and a special character.",
      }),
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type ResetValues = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const [notice, setNotice] = React.useState<string | null>(null);

  const {
    register,
    watch,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetValues>({
    resolver: zodResolver(resetSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  const passwordValue = watch("password", "");

  const onSubmit = async () => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    setNotice(
      "New password meets all strength requirements. Password reset API and token verification are pending backend integration."
    );
  };

  return (
    <AuthShell
      headline="Set a new password."
      description="Choose a strong password to protect your candidate profile and persistent career memory."
    >
      <Card className="p-6 sm:p-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Reset password
          </h1>
          <p className="text-sm text-foreground-secondary">
            Create a new password for your MINI account.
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
          <PasswordInput
            label="New password"
            placeholder="Enter new password"
            autoComplete="new-password"
            error={errors.password?.message}
            {...register("password")}
          />

          <PasswordStrength password={passwordValue} />

          <PasswordInput
            label="Confirm new password"
            placeholder="Re-enter new password"
            autoComplete="new-password"
            error={errors.confirmPassword?.message}
            {...register("confirmPassword")}
          />

          <Button type="submit" isLoading={isSubmitting} className="h-11 w-full">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Update Password
          </Button>
        </form>

        <div className="mt-6 border-t border-border pt-4 text-center text-xs">
          <Link
            href="/login"
            className="inline-flex items-center gap-1 font-medium text-foreground-secondary hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Return to login
          </Link>
        </div>
      </Card>
    </AuthShell>
  );
}
