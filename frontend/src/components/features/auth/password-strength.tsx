import { Check, Circle } from "lucide-react";

interface PasswordStrengthProps {
  password: string;
}

const PASSWORD_RULES = [
  { label: "At least 8 characters", test: (value: string) => value.length >= 8 },
  { label: "Uppercase letter", test: (value: string) => /[A-Z]/.test(value) },
  { label: "Lowercase letter", test: (value: string) => /[a-z]/.test(value) },
  { label: "Number", test: (value: string) => /\d/.test(value) },
  { label: "Special character", test: (value: string) => /[^A-Za-z0-9]/.test(value) },
] as const;

export function getPasswordScore(password: string): number {
  return PASSWORD_RULES.reduce((score, rule) => (rule.test(password) ? score + 1 : score), 0);
}

export function PasswordStrength({ password }: PasswordStrengthProps) {
  const score = getPasswordScore(password);
  const label =
    score === 0
      ? "Enter a password"
      : score <= 2
        ? "Weak"
        : score === 3
          ? "Fair"
          : score === 4
            ? "Good"
            : "Strong";

  const barTone =
    score <= 2 ? "bg-status-error" : score === 3 ? "bg-status-warning" : "bg-status-success";

  return (
    <div className="space-y-2.5 rounded-md border border-border bg-secondary p-3">
      <div className="flex items-center justify-between text-xs">
        <span className="text-foreground-secondary">Password strength</span>
        <span className="font-mono font-medium text-foreground">{label}</span>
      </div>

      <div className="grid grid-cols-5 gap-1.5" aria-hidden="true">
        {PASSWORD_RULES.map((_, idx) => (
          <div
            key={idx}
            className={`h-1.5 rounded-full transition-colors duration-fast ${
              idx < score ? barTone : "bg-elevated"
            }`}
          />
        ))}
      </div>

      <ul className="grid grid-cols-1 gap-1 pt-0.5 sm:grid-cols-2">
        {PASSWORD_RULES.map((rule) => {
          const met = rule.test(password);
          return (
            <li
              key={rule.label}
              className={`flex items-center gap-1.5 text-[11px] ${
                met ? "text-status-success" : "text-foreground-muted"
              }`}
            >
              {met ? (
                <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              )}
              <span>{rule.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
