import { cn } from "@/lib/utils";

interface AvatarProps {
  initials: string;
  alt?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const SIZE_CLASSES = {
  sm: "h-8 w-8 text-xs",
  md: "h-9 w-9 text-xs",
  lg: "h-12 w-12 text-sm",
} as const;

export function Avatar({
  initials,
  alt = "Candidate avatar",
  size = "md",
  className,
}: AvatarProps) {
  return (
    <div
      role="img"
      aria-label={alt}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full border border-active bg-accent-soft font-display font-semibold text-accent-secondary",
        SIZE_CLASSES[size],
        className
      )}
    >
      {initials.slice(0, 2).toUpperCase()}
    </div>
  );
}
