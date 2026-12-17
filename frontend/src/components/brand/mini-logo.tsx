import { cn } from "@/lib/utils";

interface MiniLogoProps {
  variant?: "full" | "compact";
  tone?: "brand" | "monochrome";
  surface?: "default" | "sidebar";
  className?: string;
}

export function MiniLogo({
  variant = "full",
  tone = "brand",
  surface = "default",
  className,
}: MiniLogoProps) {
  const strokePrimary = tone === "monochrome" ? "currentColor" : "url(#mini-prism-gradient)";
  const coreFill = tone === "monochrome" ? "currentColor" : "url(#mini-prism-gradient)";
  const wordmarkClass = surface === "sidebar" ? "text-sidebar-foreground" : "text-foreground";
  const polygonFill = surface === "sidebar" ? "var(--sidebar-active)" : "var(--bg-elevated)";
  const innerStroke = surface === "sidebar" ? "#e2e8f0" : "var(--text-secondary)";

  return (
    <div className={cn("inline-flex items-center gap-2.5 select-none", className)}>
      <svg
        width={variant === "compact" ? 28 : 32}
        height={variant === "compact" ? 28 : 32}
        viewBox="0 0 36 36"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id="mini-prism-gradient"
            x1="5"
            y1="4"
            x2="31"
            y2="32"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="var(--accent-secondary)" />
            <stop offset="100%" stopColor="var(--accent-cyan)" />
          </linearGradient>
        </defs>
        <polygon
          points="18,3 29.5,9.5 29.5,26.5 18,33 6.5,26.5 6.5,9.5"
          fill={polygonFill}
          stroke={strokePrimary}
          strokeWidth="1.75"
        />
        <path
          d="M11 14L18 18L25 14"
          stroke={innerStroke}
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M18 18V27" stroke={innerStroke} strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="18" cy="18" r="3" fill={coreFill} />
      </svg>
      {variant === "full" && (
        <span className={cn("font-display text-lg font-bold tracking-tight", wordmarkClass)}>
          MINI
        </span>
      )}
    </div>
  );
}
