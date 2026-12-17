import { NotificationCenterView } from "@/components/features/system/notification-center-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import {
  loadDevOpportunityScenarios,
  loadDevStudioScenarios,
  loadDevSystemScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const [sysScenarios, oppScenarios, studioScenarios] = await Promise.all([
    loadDevSystemScenarios(),
    loadDevOpportunityScenarios(),
    loadDevStudioScenarios(),
  ]);

  if (!sysScenarios || !oppScenarios || !studioScenarios) {
    return <AuthRequiredGate routeLabel="Notifications" />;
  }

  return (
    <NotificationCenterView
      initialSystemScenarios={sysScenarios}
      initialOppScenarios={oppScenarios}
      initialStudioScenarios={studioScenarios}
    />
  );
}
