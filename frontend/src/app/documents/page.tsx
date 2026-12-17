import * as React from "react";

import { DocumentManagerView } from "@/components/features/documents/document-manager-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import { loadDevCareerScenarios } from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function DocumentManagerPage() {
  const scenarios = await loadDevCareerScenarios();

  if (!scenarios) {
    return <AuthRequiredGate routeLabel="Document Manager" />;
  }

  return (
    <React.Suspense fallback={null}>
      <DocumentManagerView initialScenarios={scenarios} />
    </React.Suspense>
  );
}
