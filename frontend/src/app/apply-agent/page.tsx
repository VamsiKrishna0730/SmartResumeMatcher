import { ApplyAgentView } from "@/components/features/apply-agent/apply-agent-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevApplyAgentScenarios,
  loadDevOpportunityScenarios,
  loadDevStudioScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function ApplyAgentPage() {
  const [scenarios, oppScenarios, studioScenarios] = await Promise.all([
    loadDevApplyAgentScenarios(),
    loadDevOpportunityScenarios(),
    loadDevStudioScenarios(),
  ]);

  if (!scenarios || !oppScenarios || !studioScenarios) {
    return <AuthRequiredGate routeLabel="MINI Apply Agent" />;
  }

  const { getDevelopmentApplyAgentExtraResume } = await import("@/lib/apply-agent/dev-fixtures");

  return (
    <ApplyAgentView
      initialScenarios={scenarios}
      initialOppScenarios={oppScenarios}
      initialStudioScenarios={studioScenarios}
      extraEligibleResume={getDevelopmentApplyAgentExtraResume()}
    />
  );
}
