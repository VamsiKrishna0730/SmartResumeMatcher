"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  Briefcase,
  CheckCircle2,
  Database,
  FileText,
  Lock,
  Sparkles,
} from "lucide-react";
import { motion, useReducedMotion } from "motion/react";

import {
  type AssistantVisualState,
  MiniAssistantSymbol,
} from "@/components/brand/mini-assistant-symbol";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ProgressBar } from "@/components/ui/progress";

type PreviewTab = "memory" | "match" | "pipeline";

const PREVIEW_TABS: Array<{ id: PreviewTab; label: string; assistant: AssistantVisualState }> = [
  { id: "memory", label: "Career Memory", assistant: "idle" },
  { id: "match", label: "Job Match", assistant: "thinking" },
  { id: "pipeline", label: "Resume Gate", assistant: "processing" },
];

export function LandingHero() {
  const [activeTab, setActiveTab] = React.useState<PreviewTab>("memory");
  const prefersReducedMotion = useReducedMotion();

  const currentTab = PREVIEW_TABS.find((t) => t.id === activeTab) ?? PREVIEW_TABS[0];

  return (
    <section
      id="product"
      className="relative overflow-hidden bg-hero-aura px-4 py-16 sm:px-6 lg:px-8 lg:py-24"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage: "radial-gradient(var(--border-subtle) 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 lg:grid-cols-12">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 1, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
          className="space-y-6 lg:col-span-6"
        >
          <Badge variant="accent" className="px-3 py-1">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Persistent Career Memory &amp; External ATS Gate
          </Badge>

          <h1 className="font-display text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-[54px] lg:leading-[1.08]">
            Your Career.
            <br />
            <span className="text-accent-secondary">Remembered by AI.</span>
          </h1>

          <p className="max-w-xl text-base leading-relaxed text-foreground-secondary sm:text-lg">
            Build your career memory, discover relevant opportunities and create personalized
            resumes that reflect your real experience.
          </p>

          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <Link
              href="/register"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-accent-primary px-6 text-sm font-medium text-accent-foreground shadow-glow transition-all duration-fast hover:opacity-95"
            >
              Get Started
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/#how-it-works"
              className="inline-flex h-11 items-center justify-center gap-2 rounded-md border border-border bg-card px-6 text-sm font-medium text-foreground transition-colors duration-fast hover:border-active hover:bg-elevated"
            >
              Explore Platform
            </Link>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-2 text-xs text-foreground-muted">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-status-success" aria-hidden="true" />
              Verified facts only — zero fabrication
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Lock className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
              Minimum 80% external ATS validation gate
            </span>
          </div>
        </motion.div>

        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 1, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.26, delay: 0.04, ease: [0.22, 1, 0.36, 1] }}
          className="relative lg:col-span-6"
        >
          <Card className="relative overflow-hidden border-border bg-card/95 p-5 shadow-elevated sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <Avatar initials="GR" alt="Illustrative candidate avatar" />
                <div>
                  <p className="font-display text-sm font-semibold text-foreground">Ganesh Rao</p>
                  <p className="text-xs text-foreground-muted">Senior Full-Stack Engineer</p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <Badge variant="neutral" className="font-mono text-[11px]">
                  Illustrative Preview
                </Badge>
                <div className="rounded-full border border-border bg-elevated p-1">
                  <MiniAssistantSymbol state={currentTab?.assistant ?? "idle"} size="sm" />
                </div>
              </div>
            </div>

            <div
              className="mt-4 flex flex-wrap gap-1.5"
              role="tablist"
              aria-label="Product preview modes"
            >
              {PREVIEW_TABS.map((tab) => {
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(tab.id)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-fast ${
                      selected
                        ? "bg-accent-primary text-accent-foreground"
                        : "bg-elevated text-foreground-secondary hover:text-foreground"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 space-y-4">
              {activeTab === "memory" && (
                <div className="space-y-3">
                  <div className="rounded-md border border-border bg-secondary p-4">
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                        <Database className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
                        Career Memory Graph (Candidate-Verified)
                      </span>
                      <Badge variant="success">Verified Sources</Badge>
                    </div>
                    <svg
                      viewBox="0 0 360 118"
                      className="mt-3 w-full"
                      role="img"
                      aria-label="Illustrative career memory connections between skills, roles, and verified documents"
                    >
                      <line
                        x1="88"
                        y1="30"
                        x2="180"
                        y2="59"
                        stroke="var(--accent-secondary)"
                        strokeWidth="1.5"
                        strokeOpacity="0.6"
                      />
                      <line
                        x1="88"
                        y1="88"
                        x2="180"
                        y2="59"
                        stroke="var(--accent-cyan)"
                        strokeWidth="1.5"
                        strokeOpacity="0.6"
                      />
                      <line
                        x1="180"
                        y1="59"
                        x2="274"
                        y2="30"
                        stroke="var(--accent-secondary)"
                        strokeWidth="1.5"
                        strokeOpacity="0.6"
                      />
                      <line
                        x1="180"
                        y1="59"
                        x2="274"
                        y2="88"
                        stroke="var(--status-success)"
                        strokeWidth="1.5"
                        strokeOpacity="0.6"
                      />

                      <rect
                        x="14"
                        y="14"
                        width="110"
                        height="30"
                        rx="8"
                        fill="var(--bg-elevated)"
                        stroke="var(--border-active)"
                      />
                      <text
                        x="69"
                        y="33"
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="11"
                      >
                        TypeScript / Next.js
                      </text>

                      <rect
                        x="14"
                        y="72"
                        width="110"
                        height="30"
                        rx="8"
                        fill="var(--bg-elevated)"
                        stroke="var(--border-subtle)"
                      />
                      <text
                        x="69"
                        y="91"
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="11"
                      >
                        FastAPI / Python
                      </text>

                      <circle
                        cx="180"
                        cy="59"
                        r="21"
                        fill="var(--bg-card)"
                        stroke="var(--accent-cyan)"
                        strokeWidth="1.75"
                      />
                      <text
                        x="180"
                        y="63"
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="10"
                        fontWeight="600"
                      >
                        Memory
                      </text>

                      <rect
                        x="234"
                        y="14"
                        width="112"
                        height="30"
                        rx="8"
                        fill="var(--bg-elevated)"
                        stroke="var(--border-subtle)"
                      />
                      <text
                        x="290"
                        y="33"
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="11"
                      >
                        Platform Project
                      </text>

                      <rect
                        x="234"
                        y="72"
                        width="112"
                        height="30"
                        rx="8"
                        fill="var(--bg-elevated)"
                        stroke="var(--status-success)"
                        strokeOpacity="0.5"
                      />
                      <text
                        x="290"
                        y="91"
                        textAnchor="middle"
                        fill="var(--text-primary)"
                        fontSize="11"
                      >
                        Master_CV.pdf
                      </text>
                    </svg>
                  </div>
                  <ProgressBar value={92} label="Illustrative Profile Completeness" />
                </div>
              )}

              {activeTab === "match" && (
                <div className="space-y-3 rounded-md border border-border bg-secondary p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
                        <Briefcase className="h-4 w-4" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-display text-sm font-semibold text-foreground">
                          Principal Product Engineer
                        </p>
                        <p className="text-xs text-foreground-muted">
                          Illustrative Role • Remote • Source: LinkedIn
                        </p>
                      </div>
                    </div>
                    <Badge variant="accent">92% Career Fit</Badge>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="success">Matched: TypeScript</Badge>
                    <Badge variant="success">Matched: Next.js</Badge>
                    <Badge variant="success">Matched: FastAPI</Badge>
                    <Badge variant="warning">Missing: Kubernetes</Badge>
                  </div>
                  <p className="text-xs leading-relaxed text-foreground-secondary">
                    Career Memory Fit measures profile alignment only. External ATS validation runs
                    separately after you accept the opportunity.
                  </p>
                </div>
              )}

              {activeTab === "pipeline" && (
                <div className="space-y-3 rounded-md border border-border bg-secondary p-4">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-xs font-medium text-foreground">
                      <FileText className="h-3.5 w-3.5 text-accent-secondary" aria-hidden="true" />
                      Resume Generation &amp; External ATS Gate
                    </span>
                    <Badge variant="warning">Locked Until Validated</Badge>
                  </div>
                  <ol className="space-y-2 text-xs">
                    {[
                      { step: "1. Reading accepted job requirements", status: "Done" },
                      { step: "2. Retrieving verified career memory", status: "Done" },
                      { step: "3. Verifying zero fabricated claims", status: "Done" },
                      { step: "4. External ATS validation (>= 80% policy)", status: "Pending" },
                    ].map((row) => (
                      <li
                        key={row.step}
                        className="flex items-center justify-between rounded border border-border bg-card px-3 py-2"
                      >
                        <span className="text-foreground-secondary">{row.step}</span>
                        <span
                          className={`font-mono text-[11px] ${
                            row.status === "Done" ? "text-status-success" : "text-status-warning"
                          }`}
                        >
                          {row.status}
                        </span>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </div>
          </Card>
        </motion.div>
      </div>
    </section>
  );
}
