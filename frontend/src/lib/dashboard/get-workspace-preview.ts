import type { ApplyAgentScenarioId, ApplyAgentWorkspaceBundle } from "@/lib/apply-agent/types";
import type { CareerScenarioId, CareerWorkspaceBundle } from "@/lib/career/types";
import type { DashboardData, DashboardScenarioId } from "@/lib/dashboard/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import type { StudioScenarioId, StudioWorkspaceBundle } from "@/lib/studio/types";
import type { SystemScenarioId, SystemWorkspaceBundle } from "@/lib/system/types";

export async function loadDevDashboardScenarios(): Promise<Record<
  DashboardScenarioId,
  DashboardData
> | null> {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const { getDevelopmentDashboardFixture } = await import("@/lib/dashboard/dev-fixtures");

  return {
    active: getDevelopmentDashboardFixture("active"),
    "new-candidate": getDevelopmentDashboardFixture("new-candidate"),
    "incomplete-profile": getDevelopmentDashboardFixture("incomplete-profile"),
    "pending-validation": getDevelopmentDashboardFixture("pending-validation"),
    offline: getDevelopmentDashboardFixture("offline"),
    "api-error": getDevelopmentDashboardFixture("api-error"),
  };
}

export async function loadDevDefaultDashboard(): Promise<DashboardData | null> {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const { getDevelopmentDashboardFixture } = await import("@/lib/dashboard/dev-fixtures");

  return getDevelopmentDashboardFixture("active");
}

export async function loadDevCareerScenarios(): Promise<Record<
  CareerScenarioId,
  CareerWorkspaceBundle
> | null> {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const { getDevelopmentCareerBundle } = await import("@/lib/career/dev-fixtures");

  return {
    active: getDevelopmentCareerBundle("active"),
    "new-candidate": getDevelopmentCareerBundle("new-candidate"),
    fresher: getDevelopmentCareerBundle("fresher"),
    "incomplete-profile": getDevelopmentCareerBundle("incomplete-profile"),
    "empty-memory": getDevelopmentCareerBundle("empty-memory"),
    "no-documents": getDevelopmentCareerBundle("no-documents"),
    offline: getDevelopmentCareerBundle("offline"),
    "api-error": getDevelopmentCareerBundle("api-error"),
  };
}

export async function loadDevOpportunityScenarios(): Promise<Record<
  OpportunityScenarioId,
  OpportunityWorkspaceBundle
> | null> {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const { getDevelopmentOpportunityBundle } = await import("@/lib/opportunities/dev-fixtures");

  return {
    active: getDevelopmentOpportunityBundle("active"),
    "new-candidate": getDevelopmentOpportunityBundle("new-candidate"),
    "incomplete-profile": getDevelopmentOpportunityBundle("incomplete-profile"),
    "missing-mandatory": getDevelopmentOpportunityBundle("missing-mandatory"),
    "analysis-pending": getDevelopmentOpportunityBundle("analysis-pending"),
    offline: getDevelopmentOpportunityBundle("offline"),
    "api-error": getDevelopmentOpportunityBundle("api-error"),
  };
}

export async function loadDevStudioScenarios(): Promise<Record<
  StudioScenarioId,
  StudioWorkspaceBundle
> | null> {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const { getDevelopmentStudioBundle } = await import("@/lib/studio/dev-fixtures");

  return {
    active: getDevelopmentStudioBundle("active"),
    "no-accepted-jobs": getDevelopmentStudioBundle("no-accepted-jobs"),
    fresher: getDevelopmentStudioBundle("fresher"),
    "missing-info": getDevelopmentStudioBundle("missing-info"),
    generating: getDevelopmentStudioBundle("generating"),
    "roaster-running": getDevelopmentStudioBundle("roaster-running"),
    "improvement-required": getDevelopmentStudioBundle("improvement-required"),
    "awaiting-validation": getDevelopmentStudioBundle("awaiting-validation"),
    "provider-unavailable": getDevelopmentStudioBundle("provider-unavailable"),
    "revalidation-required": getDevelopmentStudioBundle("revalidation-required"),
    "locked-resume": getDevelopmentStudioBundle("locked-resume"),
    "empty-resumes": getDevelopmentStudioBundle("empty-resumes"),
    offline: getDevelopmentStudioBundle("offline"),
    "api-error": getDevelopmentStudioBundle("api-error"),
  };
}

export async function loadDevSystemScenarios(): Promise<Record<
  SystemScenarioId,
  SystemWorkspaceBundle
> | null> {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const { getDevelopmentSystemBundle } = await import("@/lib/system/dev-fixtures");

  return {
    active: getDevelopmentSystemBundle("active"),
    "unread-empty": getDevelopmentSystemBundle("unread-empty"),
    "assistant-unavailable": getDevelopmentSystemBundle("assistant-unavailable"),
    offline: getDevelopmentSystemBundle("offline"),
    "api-error": getDevelopmentSystemBundle("api-error"),
  };
}

export async function loadDevApplyAgentScenarios(): Promise<Record<
  ApplyAgentScenarioId,
  ApplyAgentWorkspaceBundle
> | null> {
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  const { getDevelopmentApplyAgentBundle } = await import("@/lib/apply-agent/dev-fixtures");

  return {
    "complete-profile": getDevelopmentApplyAgentBundle("complete-profile"),
    "incomplete-profile": getDevelopmentApplyAgentBundle("incomplete-profile"),
    "unknown-university": getDevelopmentApplyAgentBundle("unknown-university"),
    "missing-test-scores": getDevelopmentApplyAgentBundle("missing-test-scores"),
    "missing-work-auth": getDevelopmentApplyAgentBundle("missing-work-auth"),
    "multiple-eligible-resumes": getDevelopmentApplyAgentBundle("multiple-eligible-resumes"),
    "locked-resume": getDevelopmentApplyAgentBundle("locked-resume"),
    "unsupported-fields": getDevelopmentApplyAgentBundle("unsupported-fields"),
  };
}
