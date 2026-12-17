import { Check, Eye, FileCheck, Lock, Trash2 } from "lucide-react";

import { Card } from "@/components/ui/card";

const PRIVACY_PILLARS = [
  {
    title: "Candidate-controlled information",
    description:
      "You decide what stays in your profile and career memory. Edit, correct, or remove records at any time.",
    icon: Eye,
  },
  {
    title: "Resume generation approval",
    description:
      "MINI never starts generating a tailored resume silently in the background; generation begins only when you accept an opportunity.",
    icon: Check,
  },
  {
    title: "External submission consent",
    description:
      "Generated resumes are submitted to configured external ATS verification websites only with your explicit consent.",
    icon: Lock,
  },
  {
    title: "Verified career information",
    description:
      "Extracted document fields stay in a pending review state until you verify them, preventing unconfirmed data from entering resumes.",
    icon: FileCheck,
  },
  {
    title: "Data management & deletion",
    description:
      "Maintain isolated candidate records with full support for clearing career memory or deleting your account.",
    icon: Trash2,
  },
] as const;

export function PrivacySection() {
  return (
    <section
      id="privacy"
      className="border-t border-border bg-secondary/30 px-4 py-20 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-7xl space-y-10">
        <div className="max-w-2xl space-y-3">
          <p className="font-mono text-xs font-medium uppercase tracking-wider text-accent-cyan">
            Privacy &amp; Candidate Control
          </p>
          <h2 className="font-display text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Your Career History Stays Under Your Control
          </h2>
          <p className="text-sm leading-relaxed text-foreground-secondary sm:text-base">
            MINI is built around explicit verification, candidate isolation, and consent before
            external processing.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {PRIVACY_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <Card key={item.title} className="p-6">
                <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-md bg-accent-soft text-accent-secondary">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </div>
                <h3 className="font-display text-base font-semibold text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-foreground-secondary">
                  {item.description}
                </p>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
