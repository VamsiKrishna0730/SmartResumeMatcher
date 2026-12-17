import { JobDiscoveryView } from "@/components/features/opportunities/job-discovery-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import { loadDevOpportunityScenarios } from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function JobDiscoveryPage() {
  const scenarios = await loadDevOpportunityScenarios();
  if (!scenarios) {
    return <AuthRequiredGate routeLabel="Job Discovery" />;
  }
  return <JobDiscoveryView initialScenarios={scenarios} />;
}
