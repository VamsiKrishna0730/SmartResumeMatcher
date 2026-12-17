import * as React from "react";

import { CareerMemoryView } from "@/components/features/memory/career-memory-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import { loadDevCareerScenarios } from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function CareerMemoryPage() {
  const scenarios = await loadDevCareerScenarios();

  if (!scenarios) {
    return <AuthRequiredGate routeLabel="Career Memory" />;
  }

  return (
    <React.Suspense fallback={null}>
      <CareerMemoryView initialScenarios={scenarios} />
    </React.Suspense>
  );
}
