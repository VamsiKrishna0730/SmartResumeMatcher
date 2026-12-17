import { MyResumesView } from "@/components/features/studio/my-resumes-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevOpportunityScenarios,
  loadDevStudioScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function MyResumesPage() {
  const [studioScenarios, oppScenarios] = await Promise.all([
    loadDevStudioScenarios(),
    loadDevOpportunityScenarios(),
  ]);

  if (!studioScenarios || !oppScenarios) {
    return <AuthRequiredGate routeLabel="My Resumes" />;
  }

  return (
    <MyResumesView initialStudioScenarios={studioScenarios} initialOppScenarios={oppScenarios} />
  );
}
