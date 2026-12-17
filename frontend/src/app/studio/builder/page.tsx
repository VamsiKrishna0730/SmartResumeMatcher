import { ResumeBuilderView } from "@/components/features/studio/resume-builder-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevCareerScenarios,
  loadDevOpportunityScenarios,
  loadDevStudioScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function ResumeBuilderPage() {
  const [studioScenarios, oppScenarios, careerScenarios] = await Promise.all([
    loadDevStudioScenarios(),
    loadDevOpportunityScenarios(),
    loadDevCareerScenarios(),
  ]);

  if (!studioScenarios || !oppScenarios || !careerScenarios) {
    return <AuthRequiredGate routeLabel="Resume Builder" />;
  }

  return (
    <ResumeBuilderView
      initialStudioScenarios={studioScenarios}
      initialOppScenarios={oppScenarios}
      initialCareerScenarios={careerScenarios}
    />
  );
}
