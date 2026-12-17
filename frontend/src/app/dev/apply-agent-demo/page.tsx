import { notFound } from "next/navigation";

import { ApplyAgentDemoView } from "@/components/features/apply-agent/apply-agent-demo-view";
import {
  loadDevApplyAgentScenarios,
  loadDevStudioScenarios,
} from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function DevApplyAgentDemoPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }

  const [scenarios, studioScenarios] = await Promise.all([
    loadDevApplyAgentScenarios(),
    loadDevStudioScenarios(),
  ]);

  if (!scenarios || !studioScenarios) {
    notFound();
  }

  const { getDevelopmentApplyAgentExtraResume } = await import("@/lib/apply-agent/dev-fixtures");

  return (
    <ApplyAgentDemoView
      initialScenarios={scenarios}
      initialStudioScenarios={studioScenarios}
      extraEligibleResume={getDevelopmentApplyAgentExtraResume()}
    />
  );
}
