import { CandidateDashboardView } from "@/components/features/dashboard/candidate-dashboard-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevCareerScenarios,
  loadDevDashboardScenarios,
  loadDevOpportunityScenarios,
  loadDevStudioScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const [scenarios, oppScenarios, careerScenarios, studioScenarios] = await Promise.all([
    loadDevDashboardScenarios(),
    loadDevOpportunityScenarios(),
    loadDevCareerScenarios(),
    loadDevStudioScenarios(),
  ]);

  if (!scenarios || !oppScenarios || !careerScenarios || !studioScenarios) {
    return <AuthRequiredGate routeLabel="Candidate Dashboard" />;
  }

  return (
    <CandidateDashboardView
      initialScenarioData={scenarios}
      initialOpportunityScenarios={oppScenarios}
      initialCareerScenarios={careerScenarios}
      initialStudioScenarios={studioScenarios}
    />
  );
}
