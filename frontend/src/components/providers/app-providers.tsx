"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider } from "next-themes";

import { ApplyAgentSessionProvider } from "@/components/features/apply-agent/apply-agent-session-context";
import { CareerSessionProvider } from "@/components/features/career/career-session-context";
import { OpportunitySessionProvider } from "@/components/features/opportunities/opportunity-session-context";
import { StudioSessionProvider } from "@/components/features/studio/studio-session-context";
import { SystemSessionProvider } from "@/components/features/system/system-session-context";
import { ErrorBoundary } from "@/components/feedback/error-boundary";
import { ToastProvider } from "@/components/ui/toast";
import { TooltipProvider } from "@/components/ui/tooltip";

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  return (
    <ThemeProvider
      attribute="data-theme"
      defaultTheme="lavender-cloud"
      themes={["lavender-cloud", "midnight-aurora", "obsidian-intelligence"]}
      enableSystem={false}
      disableTransitionOnChange={false}
    >
      <QueryClientProvider client={queryClient}>
        <TooltipProvider delayDuration={200}>
          <ToastProvider>
            <CareerSessionProvider>
              <OpportunitySessionProvider>
                <StudioSessionProvider>
                  <SystemSessionProvider>
                    <ApplyAgentSessionProvider>
                      <ErrorBoundary>{children}</ErrorBoundary>
                    </ApplyAgentSessionProvider>
                  </SystemSessionProvider>
                </StudioSessionProvider>
              </OpportunitySessionProvider>
            </CareerSessionProvider>
          </ToastProvider>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
