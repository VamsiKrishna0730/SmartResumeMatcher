"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";

import { MiniLogo } from "@/components/brand/mini-logo";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export default function GlobalRouteError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    void error;
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-canvas bg-hero-aura px-4 py-12 text-foreground">
      <div className="mb-8">
        <Link href="/" aria-label="Go to MINI home">
          <MiniLogo />
        </Link>
      </div>

      <Card className="w-full max-w-lg p-8 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-status-error/30 bg-status-error/10 text-status-error">
          <AlertTriangle className="h-5 w-5" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-bold text-foreground">
          Unexpected interface interruption
        </h1>
        <p className="mt-2 text-sm text-foreground-secondary">
          A temporary rendering issue prevented this screen from completing safely. Your temporary
          session remains isolated.
        </p>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Button type="button" onClick={reset}>
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Retry Screen
          </Button>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-border bg-secondary px-4 text-sm font-medium text-foreground hover:border-active"
          >
            <Home className="h-4 w-4" aria-hidden="true" />
            Return Home
          </Link>
        </div>
      </Card>
    </div>
  );
}
