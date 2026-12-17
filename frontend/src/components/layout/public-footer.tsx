"use client";

import Link from "next/link";

import { MiniLogo } from "@/components/brand/mini-logo";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export function PublicFooter() {
  return (
    <footer className="border-t border-border bg-secondary/40">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-12">
          <div className="space-y-3 md:col-span-5">
            <MiniLogo />
            <p className="max-w-sm text-sm leading-relaxed text-foreground-secondary">
              An AI System for Personalized Resume Generation and Job Matching Using Persistent
              Career Memory.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div className="space-y-3">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-foreground-muted">
                Product
              </p>
              <ul className="space-y-2 text-sm text-foreground-secondary">
                <li>
                  <Link href="/#product" className="hover:text-foreground">
                    Overview
                  </Link>
                </li>
                <li>
                  <Link href="/#how-it-works" className="hover:text-foreground">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link href="/#features" className="hover:text-foreground">
                    Features
                  </Link>
                </li>
                <li>
                  <Link href="/onboarding" className="hover:text-foreground">
                    Candidate Onboarding
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-foreground-muted">
                Support
              </p>
              <ul className="space-y-2 text-sm text-foreground-secondary">
                <li>
                  <Link href="/#faq" className="hover:text-foreground">
                    Help &amp; FAQ
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-foreground">
                    Sign In
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-foreground">
                    Create Account
                  </Link>
                </li>
              </ul>
            </div>

            <div className="space-y-3">
              <p className="font-mono text-xs font-medium uppercase tracking-wider text-foreground-muted">
                Governance
              </p>
              <ul className="space-y-2 text-sm text-foreground-secondary">
                <li>
                  <Link href="/#privacy" className="hover:text-foreground">
                    Privacy
                  </Link>
                </li>
                <li>
                  <Dialog>
                    <DialogTrigger asChild>
                      <button type="button" className="hover:text-foreground">
                        Terms
                      </button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>MINI Platform Terms Summary</DialogTitle>
                        <DialogDescription>
                          Candidates retain full control over verified profile facts, document
                          imports, resume generation approvals, and external ATS submission consent.
                        </DialogDescription>
                      </DialogHeader>
                      <p className="mt-3 text-sm leading-relaxed text-foreground-secondary">
                        MINI never fabricates employment history, skills, qualifications, or
                        external ATS results. Generated resumes remain gated until all required
                        external ATS services validate the document.
                      </p>
                    </DialogContent>
                  </Dialog>
                </li>
                <li>
                  <Dialog>
                    <DialogTrigger asChild>
                      <button type="button" className="hover:text-foreground">
                        Contact
                      </button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Contact MINI</DialogTitle>
                        <DialogDescription>
                          Reach out for candidate support, data management inquiries, or integration
                          requests.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="mt-3 space-y-2 rounded-md border border-border bg-secondary p-4 text-sm text-foreground-secondary">
                        <p>
                          Support channel:{" "}
                          <span className="font-mono text-foreground">support@mini.example</span>
                        </p>
                        <p className="text-xs text-foreground-muted">
                          Illustrative contact placeholder for local platform preview.
                        </p>
                      </div>
                    </DialogContent>
                  </Dialog>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-border pt-6 text-xs text-foreground-muted sm:flex-row sm:items-center">
          <p>MINI — Persistent Career Memory &amp; ATS-Validated Resume Platform</p>
          <p>Candidate-controlled data. Genuine external ATS validation.</p>
        </div>
      </div>
    </footer>
  );
}
