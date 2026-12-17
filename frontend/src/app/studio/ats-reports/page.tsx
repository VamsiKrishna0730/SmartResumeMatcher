import { AtsReportsView } from "@/components/features/studio/ats-reports-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevOpportunityScenarios,
  loadDevStudioScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function AtsReportsPage() {
  const [studioScenarios, oppScenarios] = await Promise.all([
    loadDevStudioScenarios(),
    loadDevOpportunityScenarios(),
  ]);

  if (!studioScenarios || !oppScenarios) {
    return <AuthRequiredGate routeLabel="ATS Reports" />;
  }

  return (
    <AtsReportsView initialStudioScenarios={studioScenarios} initialOppScenarios={oppScenarios} />
  );
}
