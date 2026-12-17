"use client";

import * as React from "react";
import { ChevronDown } from "lucide-react";

import { Card } from "@/components/ui/card";

const FAQ_ITEMS = [
  {
    question: "What is MINI?",
    answer:
      "MINI is an AI-powered career platform that organizes your verified background into persistent career memory, matches you with relevant job opportunities, and generates personalized resumes validated by external ATS services.",
  },
  {
    question: "How does career memory work?",
    answer:
      "Your profile entries and confirmed extractions from uploaded resumes, transcripts, or certificates are stored in an isolated career memory workspace. MINI indexes verified facts semantically while tracking document provenance and flagging conflicts.",
  },
  {
    question: "How are job opportunities matched?",
    answer:
      "MINI evaluates job descriptions against your verified skills, experience, projects, education, and work preferences, presenting an explainable match breakdown alongside matching and missing qualifications.",
  },
  {
    question: "When is a resume generated?",
    answer:
      "Resume generation begins only after you explicitly accept a job opportunity. MINI never generates resumes automatically without your approval.",
  },
  {
    question: "How does ATS validation work?",
    answer:
      "With your consent, generated resumes are evaluated by configured external ATS checking websites. Every required website must reach at least 80% before the generated resume is unlocked for preview or download.",
  },
  {
    question: "Can I modify my resume?",
    answer:
      "Yes. Once a resume passes external ATS validation, you can edit sections manually or with MINI assistance, compare versions, and export PDF or DOCX files. Modified versions undergo revalidation while preserving your earlier validated version.",
  },
  {
    question: "How is my information managed?",
    answer:
      "Candidate records are isolated per account. Extracted document facts require manual confirmation, external submissions require consent, and you can edit or delete career memory records whenever needed.",
  },
] as const;

export function FaqSection() {
  const [openIndex, setOpenIndex] = React.useState<number | null>(0);

  return (
    <section id="faq" className="border-t border-border px-4 py-20 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl space-y-8">
        <div className="space-y-3 text-center">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-accent-secondary">
            Frequently Asked Questions
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Clear Answers Before You Begin
          </h2>
        </div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            const triggerId = `faq-trigger-${idx}`;
            return (
              <Card key={item.question} className="overflow-hidden">
                <h3>
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => setOpenIndex(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold text-foreground transition-colors hover:bg-elevated/50 sm:text-base"
                  >
                    <span>{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-foreground-muted transition-transform duration-fast ${
                        isOpen ? "rotate-180 text-accent-secondary" : ""
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                </h3>
                {isOpen && (
                  <div
                    id={panelId}
                    role="region"
                    aria-labelledby={triggerId}
                    className="border-t border-border px-5 py-4 text-sm leading-relaxed text-foreground-secondary"
                  >
                    {item.answer}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
