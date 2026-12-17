"use client";

import { motion, useReducedMotion } from "motion/react";

import { cn } from "@/lib/utils";

export type AssistantVisualState = "idle" | "thinking" | "processing" | "success";

interface MiniAssistantSymbolProps {
  state?: AssistantVisualState;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_MAP = {
  sm: 28,
  md: 36,
  lg: 48,
} as const;

export function MiniAssistantSymbol({
  state = "idle",
  size = "md",
  className,
}: MiniAssistantSymbolProps) {
  const prefersReducedMotion = useReducedMotion();
  const px = SIZE_MAP[size];

  const isActive = state === "thinking" || state === "processing";
  const isSuccess = state === "success";

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: px, height: px }}
      role="img"
      aria-label={`MINI AI Assistant (${state})`}
    >
      <motion.svg
        width={px}
        height={px}
        viewBox="0 0 40 40"
        fill="none"
        animate={
          prefersReducedMotion
            ? undefined
            : state === "thinking"
              ? { rotate: 360 }
              : state === "processing"
                ? { scale: [1, 1.06, 1] }
                : state === "idle"
                  ? { scale: [1, 1.03, 1] }
                  : { scale: [1, 1.08, 1] }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : state === "thinking"
              ? { repeat: Infinity, duration: 6, ease: "linear" }
              : state === "processing"
                ? { repeat: Infinity, duration: 1.4, ease: "easeInOut" }
                : state === "idle"
                  ? { repeat: Infinity, duration: 4, ease: "easeInOut" }
                  : { duration: 0.3 }
        }
      >
        <defs>
          <radialGradient id="mini-core-glow" cx="50%" cy="50%" r="50%">
            <stop
              offset="0%"
              stopColor={isSuccess ? "var(--status-success)" : "var(--accent-cyan)"}
              stopOpacity="0.95"
            />
            <stop
              offset="100%"
              stopColor={isSuccess ? "var(--status-success)" : "var(--accent-secondary)"}
              stopOpacity="0.15"
            />
          </radialGradient>
        </defs>
        <circle
          cx="20"
          cy="20"
          r="17"
          stroke={isSuccess ? "var(--status-success)" : "var(--border-active)"}
          strokeWidth="1.25"
          strokeDasharray={isActive ? "5 4" : undefined}
        />
        <polygon
          points="20,6 31,13 31,27 20,34 9,27 9,13"
          fill="var(--bg-elevated)"
          stroke={isSuccess ? "var(--status-success)" : "var(--accent-secondary)"}
          strokeWidth="1.5"
        />
        <circle cx="20" cy="20" r="8" fill="url(#mini-core-glow)" />
        {isSuccess ? (
          <path
            d="M15.5 20.5L18.5 23.5L25 17"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : (
          <circle cx="20" cy="20" r="3" fill="var(--accent-cyan)" />
        )}
      </motion.svg>
    </div>
  );
}
