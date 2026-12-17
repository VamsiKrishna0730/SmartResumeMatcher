"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, LogIn } from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";

import { AuthShell } from "@/components/features/auth/auth-shell";
import { ErrorState } from "@/components/feedback/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckboxField } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";

const loginSchema = z.object({
  identifier: z.string().trim().min(3, "Enter your username or email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  rememberMe: z.boolean().default(false),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const [submitting, setSubmitting] = React.useState(false);
  const [authNotice, setAuthNotice] = React.useState<string | null>(null);
  const [validationErrorBanner, setValidationErrorBanner] = React.useState<string | null>(null);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      identifier: "",
      password: "",
      rememberMe: false,
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setValidationErrorBanner(null);
    setSubmitting(true);
    await new Promise((resolve) => setTimeout(resolve, 250));
    setSubmitting(false);
    setAuthNotice(
      `Form input validated for "${values.identifier}". Backend authentication endpoint is not connected yet; no credentials were stored or transmitted.`
    );
  };

  const onInvalid = () => {
    setAuthNotice(null);
    setValidationErrorBanner("Please correct the highlighted fields before signing in.");
  };

  return (
    <AuthShell
      headline="Your verified career timeline, ready for every opportunity."
      description="Sign in to access your persistent career memory, matched roles, and external ATS-validated resumes."
      assistantState={submitting ? "processing" : "idle"}
    >
      <Card className="p-6 sm:p-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Welcome back
          </h1>
          <p className="text-sm text-foreground-secondary">
            Sign in with your MINI username or email address.
          </p>
        </div>

        {validationErrorBanner && (
          <div className="mt-4">
            <ErrorState title="Check your credentials" message={validationErrorBanner} />
          </div>
        )}

        {authNotice && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-md border border-active bg-accent-soft p-3 text-xs leading-relaxed text-foreground"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-secondary" aria-hidden="true" />
            <span>{authNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit, onInvalid)} className="mt-6 space-y-4" noValidate>
          <Input
            label="Username or email address"
            placeholder="ganesh@example.com or ganesh_rao"
            autoComplete="username"
            error={errors.identifier?.message}
            {...register("identifier")}
          />

          <PasswordInput
            label="Password"
            placeholder="Enter your password"
            autoComplete="current-password"
            error={errors.password?.message}
            {...register("password")}
          />

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Controller
              name="rememberMe"
              control={control}
              render={({ field }) => (
                <CheckboxField
                  checked={field.value}
                  onCheckedChange={field.onChange}
                  label="Remember me"
                />
              )}
            />
            <Link
              href="/forgot-password"
              className="text-xs font-medium text-accent-secondary hover:underline"
            >
              Forgot password?
            </Link>
          </div>

          <Button type="submit" isLoading={submitting} className="h-11 w-full">
            <LogIn className="h-4 w-4" aria-hidden="true" />
            Sign In
          </Button>
        </form>

        <div className="mt-6 flex flex-col gap-2 border-t border-border pt-5 text-center text-xs text-foreground-secondary">
          <p>
            New to MINI?{" "}
            <Link href="/register" className="font-medium text-accent-secondary hover:underline">
              Create an account
            </Link>
          </p>
          <p>
            Need to verify an email code?{" "}
            <Link href="/verify-email" className="font-medium text-foreground hover:underline">
              Verify email OTP
            </Link>
          </p>
        </div>
      </Card>
    </AuthShell>
  );
}
