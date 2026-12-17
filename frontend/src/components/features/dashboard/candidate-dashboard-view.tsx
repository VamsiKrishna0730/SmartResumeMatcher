"use client";

import * as React from "react";
import { WifiOff } from "lucide-react";

import { useCareerSession } from "@/components/features/career/career-session-context";
import { AiRecommendationsWidget } from "@/components/features/dashboard/ai-recommendations-widget";
import { AnalyticsSection } from "@/components/features/dashboard/analytics-section";
import { CareerMemoryWidget } from "@/components/features/dashboard/career-memory-widget";
import { KeyMetricsGrid } from "@/components/features/dashboard/key-metrics-grid";
import { RecommendedJobs } from "@/components/features/dashboard/recommended-jobs";
import { ResumeOverviewWidget } from "@/components/features/dashboard/resume-overview-widget";
import { WelcomeHero } from "@/components/features/dashboard/welcome-hero";
import { CandidateApprovalDialog } from "@/components/features/opportunities/candidate-approval-dialog";
import {
  projectDashboardJobsFromBundle,
  useOpportunitySession,
} from "@/components/features/opportunities/opportunity-session-context";
import { useStudioSession } from "@/components/features/studio/studio-session-context";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { useToast } from "@/components/ui/toast";
import { WorkspaceShell } from "@/components/workspace/workspace-shell";
import { calculateProfileCompleteness } from "@/lib/career/completeness";
import type { CareerScenarioId, CareerWorkspaceBundle } from "@/lib/career/types";
import type {
  DashboardData,
  DashboardScenarioId,
  JobOpportunity,
  ResumeOverviewItem,
} from "@/lib/dashboard/types";
import type { OpportunityScenarioId, OpportunityWorkspaceBundle } from "@/lib/opportunities/types";
import { canReleaseResumeRecord } from "@/lib/studio/release-eligibility";
import type { StudioScenarioId, StudioWorkspaceBundle } from "@/lib/studio/types";

interface CandidateDashboardViewProps {
  initialScenarioData: Record<DashboardScenarioId, DashboardData>;
  initialOpportunityScenarios?: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>;
  initialCareerScenarios?: Record<CareerScenarioId, CareerWorkspaceBundle>;
  initialStudioScenarios?: Record<StudioScenarioId, StudioWorkspaceBundle>;
}

export function CandidateDashboardView({
  initialScenarioData,
  initialOpportunityScenarios,
  initialCareerScenarios,
  initialStudioScenarios,
}: CandidateDashboardViewProps) {
  const { notify } = useToast();
  const oppSession = useOpportunitySession(initialOpportunityScenarios);
  const careerSession = useCareerSession(initialCareerScenarios);
  const studioSession = useStudioSession(initialStudioScenarios);
  const [scenario, setScenario] = React.useState<DashboardScenarioId>("active");
  const [isTransitioning, setIsTransitioning] = React.useState(false);

  const [recommendations, setRecommendations] = React.useState(
    initialScenarioData.active.recommendations
  );
  const [selectedJob, setSelectedJob] = React.useState<JobOpportunity | null>(null);

  const baseData = initialScenarioData[scenario] ?? initialScenarioData.active;
  const useSyncedOppState = Boolean(oppSession.bundle) && scenario === "active";

  const jobs = React.useMemo(() => {
    if (useSyncedOppState && oppSession.bundle) {
      return projectDashboardJobsFromBundle(oppSession.bundle).slice(0, 4);
    }
    return baseData.jobs;
  }, [useSyncedOppState, oppSession.bundle, baseData.jobs]);

  const notifications =
    useSyncedOppState && oppSession.bundle
      ? oppSession.bundle.notifications
      : baseData.notifications;

  const syncedCandidate = React.useMemo(() => {
    if (scenario !== "active" || !careerSession.bundle) return baseData.candidate;
    const { personal } = careerSession.bundle.profile;
    const first = personal.firstName.trim() || baseData.candidate.firstName;
    const last = personal.lastName.trim();
    const fullName = [first, last].filter(Boolean).join(" ") || baseData.candidate.fullName;
    const initials = `${first[0] ?? "M"}${last[0] ?? ""}`.toUpperCase();
    const completeness = calculateProfileCompleteness(careerSession.bundle.profile);
    return {
      ...baseData.candidate,
      firstName: first,
      fullName,
      initials,
      headline: personal.headline || baseData.candidate.headline,
      profileCompletion: completeness.percentage,
    };
  }, [scenario, careerSession.bundle, baseData.candidate]);

  const syncedResumes: ResumeOverviewItem[] = React.useMemo(() => {
    if (scenario !== "active" || !studioSession.bundle) return baseData.resumes;
    return studioSession.bundle.resumes.map((rec) => {
      const released = canReleaseResumeRecord(rec);
      const passedScores = rec.atsResults
        .filter((a) => typeof a.score === "number" && a.status === "Passed")
        .map((a) => `${a.providerLabel} ${a.score}%`);
      return {
        id: rec.id,
        title: rec.title,
        targetRole: rec.targetRole,
        targetCompany: rec.targetCompany,
        version: rec.currentVersion,
        updatedAt: rec.updatedAt,
        validationStatus: rec.validationStatus,
        passesExternalAtsGate: released,
        externalAtsSummary: released && passedScores.length ? passedScores.join(" • ") : null,
      };
    });
  }, [scenario, studioSession.bundle, baseData.resumes]);

  const syncedCareerMemory = React.useMemo(() => {
    if (scenario !== "active" || !careerSession.bundle) return baseData.careerMemory;
    const { profile, documents } = careerSession.bundle;
    const nodeCounts: Record<string, number> = {
      skills: profile.skills.length,
      education: profile.education.length,
      experience: profile.experience.length,
      projects: profile.projects.length,
      certifications: profile.certifications.length,
      documents: documents.length,
    };
    return {
      ...baseData.careerMemory,
      completeness: syncedCandidate.profileCompletion,
      nodes: baseData.careerMemory.nodes.map((n) => ({
        ...n,
        count: nodeCounts[n.id] ?? n.count,
      })),
    };
  }, [scenario, careerSession.bundle, baseData.careerMemory, syncedCandidate.profileCompletion]);

  const syncedMetrics = React.useMemo(() => {
    const validatedCount = syncedResumes.filter((r) => r.passesExternalAtsGate).length;
    if (!useSyncedOppState || !oppSession.bundle) {
      return {
        ...baseData.metrics,
        profileCompletion: syncedCandidate.profileCompletion,
        validatedResumes: validatedCount,
      };
    }
    const savedCount = Object.keys(oppSession.bundle.savedJobs).length;
    const activeAppCount = oppSession.bundle.applications.length;
    return {
      ...baseData.metrics,
      profileCompletion: syncedCandidate.profileCompletion,
      profileCompletionDetail: `${syncedCandidate.profileCompletion}% applicable profile checks`,
      matchedOpportunities: projectDashboardJobsFromBundle(oppSession.bundle).length,
      matchedOpportunitiesDetail: `${savedCount} saved • LinkedIn, Telegram & Direct`,
      validatedResumes: validatedCount,
      validatedResumesDetail: `${validatedCount} released (>= 80% external ATS)`,
      activeApplications: activeAppCount,
      activeApplicationsDetail: `${activeAppCount} tracked in My Applications`,
    };
  }, [
    useSyncedOppState,
    oppSession.bundle,
    baseData.metrics,
    syncedCandidate.profileCompletion,
    syncedResumes,
  ]);

  const handleScenarioChange = (nextScenario: DashboardScenarioId) => {
    setIsTransitioning(true);
    setScenario(nextScenario);
    const nextFixture = initialScenarioData[nextScenario];
    setRecommendations(nextFixture.recommendations);
    setSelectedJob(null);
    setTimeout(() => setIsTransitioning(false), 180);
  };

  const handleToggleSave = (jobId: string) => {
    if (useSyncedOppState) {
      oppSession.toggleSave(jobId);
      setSelectedJob((prev) =>
        prev && prev.id === jobId ? { ...prev, saved: !prev.saved } : prev
      );
    }
  };

  const handleRejectJob = (jobId: string) => {
    if (useSyncedOppState) {
      oppSession.rejectJob(jobId);
    }
    notify({
      tone: "info",
      title: "Opportunity dismissed",
      description: "Removed from your active preview list.",
    });
  };

  const handleAcceptOpportunity = (jobId: string) => {
    const oppJob = oppSession.bundle?.jobs.find((j) => j.id === jobId);
    if (oppJob) {
      oppSession.openApprovalForJob(oppJob);
    } else {
      notify({
        tone: "info",
        title: "Approval workflow ready",
        description: "Open Job Discovery to initiate approval for this fixture.",
      });
    }
  };

  const handleDismissRecommendation = (id: string) => {
    setRecommendations((prev) => prev.filter((item) => item.id !== id));
  };

  const handleMarkAllRead = () => {
    if (useSyncedOppState) oppSession.markAllNotificationsRead();
  };

  const handleToggleNotificationRead = (id: string) => {
    if (useSyncedOppState) oppSession.toggleNotificationRead(id);
  };

  return (
    <WorkspaceShell
      pageTitle="Dashboard"
      breadcrumbGroup="Overview"
      candidate={syncedCandidate}
      jobs={jobs}
      resumes={syncedResumes}
      notifications={notifications}
      onMarkAllNotificationsRead={handleMarkAllRead}
      onToggleNotificationRead={handleToggleNotificationRead}
      onSelectJobFromPalette={(job) => setSelectedJob(job)}
      isDevPreview={baseData.isIllustrativePreview}
      scenario={scenario}
      onScenarioChange={handleScenarioChange}
      apiAvailable={baseData.connectionState === "online"}
      externalOverlayOpen={Boolean(selectedJob)}
    >
      <div className="space-y-6">
        {baseData.connectionState === "offline" && (
          <div
            role="status"
            className="flex items-center gap-3 rounded-lg border border-status-warning/40 bg-status-warning/10 px-4 py-3 text-xs text-foreground"
          >
            <WifiOff className="h-4 w-4 shrink-0 text-status-warning" aria-hidden="true" />
            <span>
              You appear offline. Displaying cached preview data; mutating actions remain disabled.
            </span>
          </div>
        )}

        {baseData.connectionState === "api-error" ? (
          <ErrorState
            title="Career service unavailable"
            code="api_unavailable"
            message="Could not load live candidate workspace data. Switch scenario or retry once backend services are reachable."
            onRetry={() => handleScenarioChange("active")}
          />
        ) : isTransitioning ? (
          <div className="space-y-6">
            <LoadingState rows={2} />
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <LoadingState rows={1} />
              <LoadingState rows={1} />
              <LoadingState rows={1} />
              <LoadingState rows={1} />
            </div>
          </div>
        ) : (
          <>
            <WelcomeHero
              candidate={syncedCandidate}
              isNewCandidate={scenario === "new-candidate"}
              isIllustrativePreview={baseData.isIllustrativePreview}
              matchedCount={syncedMetrics.matchedOpportunities}
              savedCount={
                useSyncedOppState && oppSession.bundle
                  ? Object.keys(oppSession.bundle.savedJobs).length
                  : jobs.filter((j) => j.saved).length
              }
              appliedCount={syncedMetrics.activeApplications}
            />

            <KeyMetricsGrid metrics={syncedMetrics} />

            <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
              <div className="xl:col-span-8">
                <RecommendedJobs
                  jobs={jobs}
                  selectedJob={selectedJob}
                  onSelectJob={setSelectedJob}
                  onToggleSave={handleToggleSave}
                  onRejectJob={handleRejectJob}
                  onAcceptOpportunity={handleAcceptOpportunity}
                />
              </div>

              <div className="space-y-6 xl:col-span-4">
                <CareerMemoryWidget memory={syncedCareerMemory} />
                <AiRecommendationsWidget
                  recommendations={recommendations}
                  onDismiss={handleDismissRecommendation}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6">
                <ResumeOverviewWidget resumes={syncedResumes} />
              </div>
              <div className="lg:col-span-6">
                <AnalyticsSection analytics={baseData.analytics} />
              </div>
            </div>
          </>
        )}
      </div>
      <CandidateApprovalDialog />
    </WorkspaceShell>
  );
}
