import { MiniAssistantView } from "@/components/features/system/mini-assistant-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevCareerScenarios,
  loadDevOpportunityScenarios,
  loadDevStudioScenarios,
  loadDevSystemScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function AssistantPage() {
  const [sysScenarios, oppScenarios, studioScenarios, careerScenarios] = await Promise.all([
    loadDevSystemScenarios(),
    loadDevOpportunityScenarios(),
    loadDevStudioScenarios(),
    loadDevCareerScenarios(),
  ]);

  if (!sysScenarios || !oppScenarios || !studioScenarios || !careerScenarios) {
    return <AuthRequiredGate routeLabel="MINI Assistant" />;
  }

  return (
    <MiniAssistantView
      initialSystemScenarios={sysScenarios}
      initialOppScenarios={oppScenarios}
      initialStudioScenarios={studioScenarios}
      initialCareerScenarios={careerScenarios}
    />
  );
}
