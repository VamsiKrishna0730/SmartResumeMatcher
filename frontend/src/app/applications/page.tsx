import { ApplicationsTrackerView } from "@/components/features/opportunities/applications-tracker-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import { loadDevOpportunityScenarios } from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function ApplicationsPage() {
  const scenarios = await loadDevOpportunityScenarios();
  if (!scenarios) {
    return <AuthRequiredGate routeLabel="My Applications" />;
  }
  return <ApplicationsTrackerView initialScenarios={scenarios} />;
}
