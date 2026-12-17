import * as React from "react";

import { MyProfileView } from "@/components/features/profile/my-profile-view";
import { AuthRequiredGate } from "@/components/workspace/auth-required-gate";
import { loadDevCareerScenarios } from "@/lib/dashboard/get-workspace-preview";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const scenarios = await loadDevCareerScenarios();

  if (!scenarios) {
    return <AuthRequiredGate routeLabel="My Profile" />;
  }

  return (
    <React.Suspense fallback={null}>
      <MyProfileView initialScenarios={scenarios} />
    </React.Suspense>
  );
}
