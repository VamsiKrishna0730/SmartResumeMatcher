"use client";

import * as React from "react";
import { Check, Moon, Palette, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export const MINI_THEMES = [
  {
    id: "lavender-cloud",
    label: "Lavender Cloud",
    description: "Default light theme",
    icon: Sun,
  },
  {
    id: "midnight-aurora",
    label: "Midnight Aurora",
    description: "Deep navy aurora",
    icon: Moon,
  },
  {
    id: "obsidian-intelligence",
    label: "Obsidian Intelligence",
    description: "Precision mint dark",
    icon: Palette,
  },
] as const;

interface ThemeSwitcherProps {
  compactLabel?: boolean;
}

export function ThemeSwitcher({ compactLabel = false }: ThemeSwitcherProps) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = React.useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const activeTheme = mounted ? (theme ?? "lavender-cloud") : "lavender-cloud";
  const current = MINI_THEMES.find((item) => item.id === activeTheme) ?? MINI_THEMES[0];
  const ActiveIcon = current.icon;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" aria-label="Switch theme" className="gap-2">
          <ActiveIcon className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
          <span className={compactLabel ? "hidden 2xl:inline" : "hidden sm:inline"}>
            {current.label}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        {MINI_THEMES.map((item) => {
          const Icon = item.icon;
          const isSelected = activeTheme === item.id;
          return (
            <DropdownMenuItem
              key={item.id}
              onClick={() => setTheme(item.id)}
              className="justify-between"
            >
              <div className="flex items-center gap-2.5">
                <Icon className="h-4 w-4 text-accent-secondary" aria-hidden="true" />
                <div>
                  <p className="text-xs font-medium text-foreground">{item.label}</p>
                  <p className="text-[11px] text-foreground-muted">{item.description}</p>
                </div>
              </div>
              {isSelected && <Check className="h-3.5 w-3.5 text-accent-secondary" />}
            </DropdownMenuItem>
          );
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
