"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Info, KeyRound } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { AuthShell } from "@/components/features/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

const forgotSchema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
});

type ForgotValues = z.infer<typeof forgotSchema>;

export default function ForgotPasswordPage() {
  const [notice, setNotice] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotValues>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: ForgotValues) => {
    await new Promise((resolve) => setTimeout(resolve, 200));
    setNotice(
      `Recovery request format validated for ${values.email}. Email token delivery is not connected yet.`
    );
  };

  return (
    <AuthShell
      headline="Recover access safely."
      description="Reset instructions will be sent only to verified candidate addresses once email delivery is connected."
    >
      <Card className="p-6 sm:p-8">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
            Forgot password
          </h1>
          <p className="text-sm text-foreground-secondary">
            Enter your account email to request a password reset link.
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
          <Input
            label="Email address"
            type="email"
            placeholder="ganesh@example.com"
            autoComplete="email"
            error={errors.email?.message}
            {...register("email")}
          />

          <Button type="submit" isLoading={isSubmitting} className="h-11 w-full">
            <KeyRound className="h-4 w-4" aria-hidden="true" />
            Request Reset Link
          </Button>
        </form>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs">
          <Link
            href="/login"
            className="inline-flex items-center gap-1 font-medium text-foreground-secondary hover:text-foreground"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Return to login
          </Link>
          <Link
            href="/reset-password"
            className="font-medium text-accent-secondary hover:underline"
          >
            Preview Reset Password UI
          </Link>
        </div>
      </Card>
    </AuthShell>
  );
}
