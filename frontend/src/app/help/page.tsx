import { HelpCenterView } from "@/components/features/system/help-center-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevOpportunityScenarios,
  loadDevSystemScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function HelpPage() {
  const [sysScenarios, oppScenarios] = await Promise.all([
    loadDevSystemScenarios(),
    loadDevOpportunityScenarios(),
  ]);

  if (!sysScenarios || !oppScenarios) {
    return <AuthRequiredGate routeLabel="Help and Support" />;
  }

  return (
    <HelpCenterView initialSystemScenarios={sysScenarios} initialOppScenarios={oppScenarios} />
  );
}
