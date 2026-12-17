"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Info, Mail, Pencil } from "lucide-react";

import { AuthShell } from "@/components/features/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!local || !domain) return "c***@example.com";
  const prefix = local.slice(0, 2);
  return `${prefix}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export default function VerifyEmailPage() {
  const [email, setEmail] = React.useState("candidate@example.com");
  const [editingEmail, setEditingEmail] = React.useState(false);
  const [draftEmail, setDraftEmail] = React.useState(email);
  const [digits, setDigits] = React.useState<string[]>(["", "", "", "", "", ""]);
  const [countdown, setCountdown] = React.useState(60);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);

  const inputRefs = React.useRef<Array<HTMLInputElement | null>>([]);

  React.useEffect(() => {
    if (countdown <= 0) return;
    const timer = setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [countdown]);

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const chars = cleaned.slice(0, 6).split("");
      const next = ["", "", "", "", "", ""];
      chars.forEach((char, idx) => {
        next[idx] = char;
      });
      setDigits(next);
      const focusIdx = Math.min(chars.length, 5);
      inputRefs.current[focusIdx]?.focus();
      setError(null);
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    setError(null);
    if (index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;
    event.preventDefault();
    const next = ["", "", "", "", "", ""];
    pasted.split("").forEach((char, idx) => {
      next[idx] = char;
    });
    setDigits(next);
    setError(null);
    inputRefs.current[Math.min(pasted.length - 1, 5)]?.focus();
  };

  const handleVerify = (event: React.FormEvent) => {
    event.preventDefault();
    const code = digits.join("");
    if (code.length < 6) {
      setNotice(null);
      setError("Enter all 6 verification digits.");
      return;
    }
    setError(null);
    setNotice(
      `6-digit OTP format validated for ${maskEmail(email)}. Email OTP delivery and backend verification are not connected yet.`
    );
  };

  const handleSaveEmail = () => {
    const trimmed = draftEmail.trim();
    if (!trimmed.includes("@")) {
      setError("Enter a valid email address before updating.");
      return;
    }
    setEmail(trimmed);
    setEditingEmail(false);
    setError(null);
    setNotice(`Display email updated to ${maskEmail(trimmed)} (local UI state only).`);
  };

  return (
    <AuthShell
      headline="Verify your email address."
      description="One-time verification ensures candidate workspaces remain isolated and protected."
      assistantState="thinking"
    >
      <Card className="p-6 sm:p-8">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-accent-soft text-accent-secondary">
            <Mail className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
              OTP Verification
            </h1>
            <p className="text-sm text-foreground-secondary">
              Enter the 6-digit code intended for{" "}
              <span className="font-mono text-foreground">{maskEmail(email)}</span>
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between rounded-md border border-border bg-secondary px-3 py-2 text-xs">
          {!editingEmail ? (
            <>
              <span className="text-foreground-secondary">
                Recipient: <span className="font-mono text-foreground">{maskEmail(email)}</span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setDraftEmail(email);
                  setEditingEmail(true);
                }}
                className="inline-flex items-center gap-1 font-medium text-accent-secondary hover:underline"
              >
                <Pencil className="h-3 w-3" aria-hidden="true" />
                Change email
              </button>
            </>
          ) : (
            <div className="flex w-full items-center gap-2">
              <Input
                aria-label="Updated email address"
                value={draftEmail}
                onChange={(e) => setDraftEmail(e.target.value)}
                className="h-8 text-xs"
              />
              <Button type="button" size="sm" onClick={handleSaveEmail}>
                Save
              </Button>
            </div>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-4 text-xs text-status-error">
            {error}
          </p>
        )}

        {notice && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-md border border-active bg-accent-soft p-3 text-xs leading-relaxed text-foreground"
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-accent-secondary" aria-hidden="true" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="mt-6 space-y-5">
          <div
            className="grid grid-cols-6 gap-2 sm:gap-3"
            role="group"
            aria-label="6-digit verification code"
          >
            {digits.map((digit, index) => (
              <input
                key={index}
                ref={(el) => {
                  inputRefs.current[index] = el;
                }}
                type="text"
                inputMode="numeric"
                autoComplete={index === 0 ? "one-time-code" : "off"}
                maxLength={1}
                aria-label={`Digit ${index + 1}`}
                value={digit}
                onChange={(e) => handleDigitChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={handlePaste}
                className="h-12 w-full rounded-md border border-border bg-secondary text-center font-mono text-lg font-semibold text-foreground transition-colors focus:border-active focus:outline-none"
              />
            ))}
          </div>

          <Button type="submit" className="h-11 w-full">
            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            Verify Code
          </Button>
        </form>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4 text-xs text-foreground-secondary">
          <button
            type="button"
            disabled={countdown > 0}
            onClick={() => {
              setCountdown(60);
              setNotice("Resend timer reset (email delivery integration pending).");
            }}
            className="font-medium text-accent-secondary hover:underline disabled:cursor-not-allowed disabled:text-foreground-muted disabled:no-underline"
          >
            {countdown > 0 ? `Resend code in ${countdown}s` : "Resend verification code"}
          </button>

          <Link
            href="/login"
            className="inline-flex items-center gap-1 font-medium text-foreground hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to login
          </Link>
        </div>
      </Card>
    </AuthShell>
  );
}
