"use client";

import * as React from "react";

import type { CareerScenarioId, CareerWorkspaceBundle } from "@/lib/career/types";

interface CareerSessionContextValue {
  bundle: CareerWorkspaceBundle | null;
  scenarios: Record<CareerScenarioId, CareerWorkspaceBundle> | null;
  hydrateScenarios: (data: Record<CareerScenarioId, CareerWorkspaceBundle>) => void;
  setBundle: React.Dispatch<React.SetStateAction<CareerWorkspaceBundle | null>>;
  switchScenario: (scenario: CareerScenarioId) => void;
}

const CareerSessionContext = React.createContext<CareerSessionContextValue | null>(null);

export function CareerSessionProvider({ children }: { children: React.ReactNode }) {
  const [scenarios, setScenarios] = React.useState<Record<
    CareerScenarioId,
    CareerWorkspaceBundle
  > | null>(null);
  const [bundle, setBundle] = React.useState<CareerWorkspaceBundle | null>(null);

  const hydrateScenarios = React.useCallback(
    (data: Record<CareerScenarioId, CareerWorkspaceBundle>) => {
      setScenarios((prev) => prev ?? data);
      setBundle((prev) => prev ?? data.active);
    },
    []
  );

  const switchScenario = React.useCallback(
    (scenario: CareerScenarioId) => {
      if (!scenarios) return;
      setBundle((prev) => {
        if (prev) {
          prev.documents.forEach((doc) => {
            if (doc.objectUrl) {
              URL.revokeObjectURL(doc.objectUrl);
            }
          });
        }
        return scenarios[scenario] ?? scenarios.active;
      });
    },
    [scenarios]
  );

  React.useEffect(() => {
    return () => {
      if (bundle) {
        bundle.documents.forEach((doc) => {
          if (doc.objectUrl) {
            URL.revokeObjectURL(doc.objectUrl);
          }
        });
      }
    };
    // Cleanup temporary object URLs on full provider unmount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <CareerSessionContext.Provider
      value={{ bundle, scenarios, hydrateScenarios, setBundle, switchScenario }}
    >
      {children}
    </CareerSessionContext.Provider>
  );
}

export function useCareerSession(
  initialScenarios?: Record<CareerScenarioId, CareerWorkspaceBundle>
) {
  const ctx = React.useContext(CareerSessionContext);
  if (!ctx) {
    throw new Error("useCareerSession must be used within CareerSessionProvider");
  }

  React.useEffect(() => {
    if (initialScenarios && !ctx.bundle) {
      ctx.hydrateScenarios(initialScenarios);
    }
  }, [initialScenarios, ctx]);

  const activeBundle = ctx.bundle ?? initialScenarios?.active ?? null;

  return {
    bundle: activeBundle,
    setBundle: ctx.setBundle,
    switchScenario: ctx.switchScenario,
  };
}
