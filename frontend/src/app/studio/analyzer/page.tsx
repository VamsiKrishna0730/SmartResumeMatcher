import { ResumeAnalyzerView } from "@/components/features/studio/resume-analyzer-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevOpportunityScenarios,
  loadDevStudioScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function ResumeAnalyzerPage() {
  const [studioScenarios, oppScenarios] = await Promise.all([
    loadDevStudioScenarios(),
    loadDevOpportunityScenarios(),
  ]);

  if (!studioScenarios || !oppScenarios) {
    return <AuthRequiredGate routeLabel="Resume Analyzer" />;
  }

  return (
    <ResumeAnalyzerView
      initialStudioScenarios={studioScenarios}
      initialOppScenarios={oppScenarios}
    />
  );
}
