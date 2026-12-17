"use client";

import Link from "next/link";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

import {
  type AssistantVisualState,
  MiniAssistantSymbol,
} from "@/components/brand/mini-assistant-symbol";
import { MiniLogo } from "@/components/brand/mini-logo";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";

interface AuthShellProps {
  headline: string;
  description: string;
  assistantState?: AssistantVisualState;
  children: React.ReactNode;
}

export function AuthShell({
  headline,
  description,
  assistantState = "idle",
  children,
}: AuthShellProps) {
  return (
    <div className="min-h-screen bg-canvas text-foreground lg:grid lg:grid-cols-12">
      <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-secondary p-10 lg:col-span-5 lg:flex">
        {/* Layered translucent geometric panels inspired by bright editorial prism artwork */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-72 w-72 rounded-full bg-accent-secondary/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-6 h-80 w-80 rounded-full bg-accent-cyan/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-14 right-8 flex items-end gap-2 opacity-80"
        >
          <div className="h-44 w-12 -rotate-12 rounded-xl border border-accent-secondary/30 bg-gradient-to-t from-accent-primary/25 via-accent-secondary/10 to-transparent backdrop-blur-sm" />
          <div className="h-56 w-12 -rotate-12 rounded-xl border border-accent-cyan/30 bg-gradient-to-t from-accent-cyan/25 via-accent-secondary/15 to-transparent backdrop-blur-sm" />
          <div className="h-64 w-12 -rotate-12 rounded-xl border border-accent-primary/35 bg-gradient-to-t from-accent-primary/30 via-accent-cyan/15 to-transparent backdrop-blur-sm" />
        </div>

        <div className="relative z-10 flex items-center justify-between">
          <Link href="/" className="rounded-sm">
            <MiniLogo />
          </Link>
        </div>

        <div className="relative z-10 my-auto space-y-6">
          <div className="relative flex h-36 w-36 items-center justify-center rounded-2xl border border-border bg-card/90 shadow-elevated backdrop-blur-md">
            <svg
              viewBox="0 0 180 180"
              className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
              aria-hidden="true"
            >
              <circle
                cx="90"
                cy="90"
                r="68"
                fill="none"
                stroke="var(--border-subtle)"
                strokeDasharray="4 6"
              />
              <circle
                cx="90"
                cy="90"
                r="48"
                fill="none"
                stroke="var(--border-active)"
                strokeWidth="1"
              />
            </svg>
            <MiniAssistantSymbol state={assistantState} size="lg" />
          </div>

          <div className="space-y-3">
            <h2 className="font-display text-3xl font-bold leading-tight tracking-tight text-foreground sm:text-4xl">
              {headline}
            </h2>
            <p className="max-w-sm text-sm leading-relaxed text-foreground-secondary">
              {description}
            </p>
          </div>

          <ul className="space-y-2.5 text-xs text-foreground-secondary">
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-status-success" aria-hidden="true" />
              <span>Candidate-isolated persistent career memory</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-cyan" aria-hidden="true" />
              <span>Resume generation starts only after explicit approval</span>
            </li>
            <li className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-accent-secondary" aria-hidden="true" />
              <span>Genuine external ATS validation (&gt;= 80% gate)</span>
            </li>
          </ul>
        </div>

        <p className="relative z-10 text-xs text-foreground-muted">
          MINI — Career Memory &amp; ATS-Validated Resume Platform
        </p>
      </aside>

      <main className="flex min-h-screen flex-col justify-between bg-canvas px-4 py-6 sm:px-8 lg:col-span-7 lg:px-12">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link href="/" className="lg:hidden">
              <MiniLogo />
            </Link>
            <Link
              href="/"
              className="hidden items-center gap-1.5 text-xs font-medium text-foreground-secondary hover:text-foreground lg:inline-flex"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Back to MINI
            </Link>
          </div>
          <ThemeSwitcher />
        </div>

        <div className="mx-auto my-8 w-full max-w-md">{children}</div>

        <p className="text-center text-xs text-foreground-muted">
          Candidate-controlled career data • Protected workspace architecture
        </p>
      </main>
    </div>
  );
}
