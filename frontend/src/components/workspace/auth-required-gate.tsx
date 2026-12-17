import Link from "next/link";
import { Lock } from "lucide-react";

import { MiniLogo } from "@/components/brand/mini-logo";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";

interface AuthRequiredGateProps {
  routeLabel?: string;
}

export function AuthRequiredGate({ routeLabel = "Candidate Workspace" }: AuthRequiredGateProps) {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-canvas bg-hero-aura px-4 py-12 text-foreground">
      <Card className="w-full max-w-md space-y-5 p-8 text-center">
        <div className="flex justify-center">
          <MiniLogo />
        </div>
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-accent-soft text-accent-secondary">
          <Lock className="h-5 w-5" aria-hidden="true" />
        </div>
        <div className="space-y-2">
          <Badge variant="warning">Authentication Required</Badge>
          <h1 className="font-display text-2xl font-bold text-foreground">{routeLabel}</h1>
          <p className="text-sm leading-relaxed text-foreground-secondary">
            Candidate workspaces require authenticated sessions in production. Development fixture
            previews are strictly disabled outside development mode.
          </p>
        </div>
        <div className="flex flex-col gap-2.5 pt-2 sm:flex-row sm:justify-center">
          <Link
            href="/login"
            className="inline-flex h-10 items-center justify-center rounded-md bg-accent-primary px-5 text-sm font-medium text-accent-foreground shadow-glow"
          >
            Sign In
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center justify-center rounded-md border border-border px-5 text-sm font-medium text-foreground hover:bg-elevated"
          >
            Return Home
          </Link>
        </div>
      </Card>
    </main>
  );
}
