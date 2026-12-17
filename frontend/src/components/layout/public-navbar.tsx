"use client";

import * as React from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";

import { MiniLogo } from "@/components/brand/mini-logo";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { Button } from "@/components/ui/button";

const NAV_LINKS = [
  { href: "/#product", label: "Product" },
  { href: "/#how-it-works", label: "How It Works" },
  { href: "/#features", label: "Features" },
  { href: "/#faq", label: "FAQ" },
] as const;

export function PublicNavbar() {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  React.useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <header className="sticky top-0 z-sticky border-b border-border bg-topbar backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link href="/" className="shrink-0 rounded-sm">
          <MiniLogo />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-6 md:flex">
          {NAV_LINKS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-foreground-secondary transition-colors duration-fast hover:text-foreground"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <ThemeSwitcher />
          <Link
            href="/login"
            className="inline-flex h-9 items-center justify-center rounded-md px-3.5 text-sm font-medium text-foreground-secondary transition-colors duration-fast hover:bg-elevated hover:text-foreground"
          >
            Sign In
          </Link>
          <Link
            href="/register"
            className="inline-flex h-9 items-center justify-center rounded-md bg-accent-primary px-4 text-sm font-medium text-accent-foreground shadow-glow transition-opacity duration-fast hover:opacity-95"
          >
            Get Started
          </Link>
        </div>

        <div className="flex items-center gap-2 md:hidden">
          <ThemeSwitcher />
          <Button
            type="button"
            variant="outline"
            size="icon"
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            aria-expanded={mobileOpen}
            aria-controls="mobile-public-nav"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="h-11 w-11"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </Button>
        </div>
      </div>

      {mobileOpen && (
        <div id="mobile-public-nav" className="border-t border-border bg-card px-4 py-4 md:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="flex h-11 items-center rounded-md px-3 text-sm font-medium text-foreground-secondary hover:bg-elevated hover:text-foreground"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <div className="mt-4 grid grid-cols-2 gap-2.5 border-t border-border pt-4">
            <Link
              href="/login"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-md border border-border bg-transparent text-sm font-medium text-foreground hover:bg-elevated"
            >
              Sign In
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileOpen(false)}
              className="inline-flex h-11 items-center justify-center rounded-md bg-accent-primary text-sm font-medium text-accent-foreground shadow-glow"
            >
              Get Started
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
