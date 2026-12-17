import Link from "next/link";
import { ArrowLeft, Compass, Home } from "lucide-react";

import { MiniLogo } from "@/components/brand/mini-logo";
import { Card } from "@/components/ui/card";

export default function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas bg-hero-aura px-4 py-12 text-foreground">
      <div className="mb-8">
        <Link href="/" aria-label="Go to MINI home">
          <MiniLogo />
        </Link>
      </div>

      <Card className="w-full max-w-lg p-8 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-wider text-accent-cyan">
          HTTP 404 • Route Not Found
        </p>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          This workspace route could not be found
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-foreground-secondary">
          The page you requested does not exist or may have moved. Return to the MINI public landing
          page or open the Candidate Dashboard navigation.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-secondary px-4 text-sm font-medium text-foreground transition-colors hover:border-active"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Landing Page
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-accent-primary px-4 text-sm font-medium text-accent-foreground shadow-glow transition-opacity hover:opacity-95"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            Open Dashboard
          </Link>
          <Link
            href="/help"
            className="inline-flex h-10 items-center justify-center gap-1.5 px-3 text-sm font-medium text-accent-secondary hover:underline"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Help &amp; Support
          </Link>
        </div>
      </Card>
    </div>
  );
}
