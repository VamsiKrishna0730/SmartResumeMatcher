import { SettingsView } from "@/components/features/system/settings-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevApplyAgentScenarios,
  loadDevCareerScenarios,
  loadDevOpportunityScenarios,
  loadDevSystemScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [sysScenarios, oppScenarios, careerScenarios, applyScenarios] = await Promise.all([
    loadDevSystemScenarios(),
    loadDevOpportunityScenarios(),
    loadDevCareerScenarios(),
    loadDevApplyAgentScenarios(),
  ]);

  if (!sysScenarios || !oppScenarios || !careerScenarios || !applyScenarios) {
    return <AuthRequiredGate routeLabel="Settings" />;
  }

  return (
    <SettingsView
      initialSystemScenarios={sysScenarios}
      initialOppScenarios={oppScenarios}
      initialCareerScenarios={careerScenarios}
      initialApplyScenarios={applyScenarios}
    />
  );
}
