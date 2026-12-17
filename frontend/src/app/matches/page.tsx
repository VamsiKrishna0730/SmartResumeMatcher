import { MatchedJobsView } from "@/components/features/opportunities/matched-jobs-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import { loadDevOpportunityScenarios } from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function MatchedJobsPage() {
  const scenarios = await loadDevOpportunityScenarios();
  if (!scenarios) {
    return <AuthRequiredGate routeLabel="Matched Jobs" />;
  }
  return <MatchedJobsView initialScenarios={scenarios} />;
}
