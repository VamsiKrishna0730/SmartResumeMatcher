import { SavedJobsView } from "@/components/features/opportunities/saved-jobs-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import { loadDevOpportunityScenarios } from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function SavedJobsPage() {
  const scenarios = await loadDevOpportunityScenarios();
  if (!scenarios) {
    return <AuthRequiredGate routeLabel="Saved Jobs" />;
  }
  return <SavedJobsView initialScenarios={scenarios} />;
}
