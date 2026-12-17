"use client";

import * as React from "react";

import type { JobOpportunity, NotificationItem } from "@/lib/dashboard/types";
import type {
  ApplicationStatus,
  CandidateApplicationRecord,
  EmploymentType,
  FollowUpReminder,
  OpportunityJob,
  OpportunityScenarioId,
  OpportunityWorkspaceBundle,
} from "@/lib/opportunities/types";
import type { WorkArrangement } from "@/lib/dashboard/types";

export interface ManualJobInput {
  jobTitle: string;
  companyName: string;
  location: string;
  workArrangement: WorkArrangement;
  employmentType: EmploymentType;
  applicationUrl: string;
  description: string;
  notes: string;
}

interface AcceptResult {
  created: boolean;
  reason?: "already_accepted" | "expired" | "offline" | "missing";
  application?: CandidateApplicationRecord;
}

interface OpportunitySessionContextValue {
  bundle: OpportunityWorkspaceBundle | null;
  scenarios: Record<OpportunityScenarioId, OpportunityWorkspaceBundle> | null;
  hydrateScenarios: (data: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>) => void;
  switchScenario: (scenario: OpportunityScenarioId) => void;
  toggleSave: (jobId: string) => boolean;
  removeSaved: (jobId: string) => void;
  updateSavedDetails: (jobId: string, notes: string, category?: string) => void;
  rejectJob: (jobId: string) => void;
  restoreRejectedJob: (jobId: string) => void;
  markViewed: (jobId: string) => void;
  reportExpired: (jobId: string) => void;
  addManualJob: (input: ManualJobInput) => OpportunityJob;
  toggleSourceEnabled: (sourceId: string) => void;
  acceptOpportunity: (jobId: string) => AcceptResult;
  updateApplicationStatus: (appId: string, nextStatus: ApplicationStatus, note?: string) => void;
  addFollowUp: (appId: string, payload: { title: string; dueDate: string; notes: string }) => void;
  toggleFollowUp: (appId: string, followUpId: string) => void;
  updateApplicationNotes: (appId: string, notes: string) => void;
  markAllNotificationsRead: () => void;
  toggleNotificationRead: (id: string) => void;
  approvalJob: OpportunityJob | null;
  openApprovalForJob: (job: OpportunityJob) => void;
  closeApprovalDialog: () => void;
  compareJobIds: string[];
  toggleCompareJob: (jobId: string) => { added: boolean; limitReached?: boolean };
  clearCompareJobs: () => void;
}

const OpportunitySessionContext = React.createContext<OpportunitySessionContextValue | null>(null);

export function OpportunitySessionProvider({ children }: { children: React.ReactNode }) {
  const [scenarios, setScenarios] = React.useState<Record<
    OpportunityScenarioId,
    OpportunityWorkspaceBundle
  > | null>(null);
  const [bundle, setBundle] = React.useState<OpportunityWorkspaceBundle | null>(null);
  const [approvalJob, setApprovalJob] = React.useState<OpportunityJob | null>(null);
  const [compareJobIds, setCompareJobIds] = React.useState<string[]>([]);

  const hydrateScenarios = React.useCallback(
    (data: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>) => {
      setScenarios((prev) => prev ?? data);
      setBundle((prev) => prev ?? data.active);
    },
    []
  );

  const switchScenario = React.useCallback(
    (scenario: OpportunityScenarioId) => {
      if (!scenarios) return;
      setBundle(scenarios[scenario] ?? scenarios.active);
      setApprovalJob(null);
      setCompareJobIds([]);
    },
    [scenarios]
  );

  const toggleSave = React.useCallback((jobId: string): boolean => {
    let nowSaved = false;
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      const nextSaved = { ...prev.savedJobs };
      if (nextSaved[jobId]) {
        delete nextSaved[jobId];
        nowSaved = false;
      } else {
        const job = prev.jobs.find((j) => j.id === jobId);
        nextSaved[jobId] = {
          jobId,
          savedAt: new Date().toISOString().slice(0, 10),
          category: job?.category ?? "General",
          notes: "",
        };
        nowSaved = true;
      }
      return { ...prev, savedJobs: nextSaved };
    });
    return nowSaved;
  }, []);

  const removeSaved = React.useCallback((jobId: string) => {
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      if (!prev.savedJobs[jobId]) return prev;
      const nextSaved = { ...prev.savedJobs };
      delete nextSaved[jobId];
      return { ...prev, savedJobs: nextSaved };
    });
  }, []);

  const updateSavedDetails = React.useCallback(
    (jobId: string, notes: string, category?: string) => {
      setBundle((prev) => {
        if (!prev || !prev.savedJobs[jobId]) return prev;
        return {
          ...prev,
          savedJobs: {
            ...prev.savedJobs,
            [jobId]: {
              ...prev.savedJobs[jobId],
              notes,
              category: category ?? prev.savedJobs[jobId].category,
            },
          },
        };
      });
    },
    []
  );

  const rejectJob = React.useCallback((jobId: string) => {
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      if (prev.rejectedJobIds.includes(jobId)) return prev;
      const nextSaved = { ...prev.savedJobs };
      delete nextSaved[jobId];
      return {
        ...prev,
        savedJobs: nextSaved,
        rejectedJobIds: [...prev.rejectedJobIds, jobId],
      };
    });
    setCompareJobIds((prev) => prev.filter((id) => id !== jobId));
  }, []);

  const restoreRejectedJob = React.useCallback((jobId: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        rejectedJobIds: prev.rejectedJobIds.filter((id) => id !== jobId),
      };
    });
  }, []);

  const markViewed = React.useCallback((jobId: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      const target = prev.jobs.find((j) => j.id === jobId);
      if (!target || target.previouslyViewed) return prev;
      return {
        ...prev,
        jobs: prev.jobs.map((j) => (j.id === jobId ? { ...j, previouslyViewed: true } : j)),
      };
    });
  }, []);

  const reportExpired = React.useCallback((jobId: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        jobs: prev.jobs.map((j) =>
          j.id === jobId ? { ...j, isExpired: true, expiredReported: true } : j
        ),
      };
    });
  }, []);

  const addManualJob = React.useCallback((input: ManualJobInput): OpportunityJob => {
    const id = `manual-job-${Date.now()}`;
    const initials =
      input.companyName
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((w) => w.charAt(0).toUpperCase())
        .join("") || "MJ";

    const newJob: OpportunityJob = {
      id,
      stableGroupId: `grp-${id}`,
      companyInitials: initials,
      companyName: input.companyName.trim(),
      companySummary: "Candidate-entered opportunity awaiting AI analysis.",
      jobTitle: input.jobTitle.trim(),
      keywords: ["Manual Entry", input.employmentType, input.workArrangement],
      category: "Manual Entry",
      location: input.location.trim() || "Not disclosed",
      country: "Not disclosed",
      stateProvince: "",
      city: "",
      workArrangement: input.workArrangement,
      employmentType: input.employmentType,
      experienceLevel: "Experienced",
      minExperienceYears: null,
      maxExperienceYears: null,
      salaryMin: null,
      salaryMax: null,
      currency: null,
      salaryDisplay: null,
      postedDate: "Just added",
      postedDaysAgo: 0,
      deadline: null,
      daysUntilDeadline: null,
      isExpired: false,
      sourcePlatform: "Manual Entry",
      sourceChannelName: "Manual Job Description Entry",
      applicationUrl: input.applicationUrl.trim() || null,
      workAuthorizationRequirement: null,
      matchPercentage: null,
      matchCategory: "Needs Additional Skills",
      matchBreakdown: null,
      matchingSkills: [],
      missingSkills: [],
      missingInformation: ["AI job description analysis & skill extraction pending"],
      unmetMandatoryRequirements: [],
      relevantProjects: [],
      relevantExperience: [],
      description: input.description.trim(),
      responsibilities: [],
      mandatoryQualifications: [],
      preferredQualifications: [],
      benefits: [],
      matchExplanation:
        "Manual entry saved in temporary session state. Automated skill extraction runs once AI providers are connected.",
      isManualEntry: true,
      isNewlyMatched: false,
      previouslyViewed: true,
    };

    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        jobs: [newJob, ...prev.jobs],
      };
    });
    return newJob;
  }, []);

  const toggleSourceEnabled = React.useCallback((sourceId: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        sources: prev.sources.map((src) =>
          src.id === sourceId ? { ...src, enabled: !src.enabled } : src
        ),
      };
    });
  }, []);

  const acceptOpportunity = React.useCallback((jobId: string): AcceptResult => {
    let result: AcceptResult = { created: false, reason: "missing" };
    setBundle((prev) => {
      if (!prev) return prev;
      if (prev.connectionState !== "online") {
        result = { created: false, reason: "offline" };
        return prev;
      }
      const job = prev.jobs.find((j) => j.id === jobId);
      if (!job) {
        result = { created: false, reason: "missing" };
        return prev;
      }
      if (job.isExpired) {
        result = { created: false, reason: "expired" };
        return prev;
      }
      const existing = prev.applications.find((app) => app.jobId === jobId);
      if (existing) {
        result = { created: false, reason: "already_accepted", application: existing };
        return prev;
      }

      const nowTime = "Just now";
      const createdApp: CandidateApplicationRecord = {
        id: `app-${job.id}`,
        jobId: job.id,
        companyInitials: job.companyInitials,
        companyName: job.companyName,
        jobTitle: job.jobTitle,
        location: job.location,
        workArrangement: job.workArrangement,
        sourcePlatform: job.sourcePlatform,
        applicationUrl: job.applicationUrl,
        jobDescriptionSummary: job.description,
        status: "Accepted",
        appliedDate: null,
        lastUpdated: nowTime,
        associatedResumeId: null,
        associatedResumeTitle: null,
        associatedResumeVersion: null,
        resumePassesExternalAtsGate: false,
        externalAtsSummary: null,
        recruiterName: null,
        recruiterContact: null,
        notes: "Approved in Candidate Workflow. Resume generation integration pending.",
        followUps: [],
        history: [
          {
            id: `hist-${Date.now()}`,
            status: "Accepted",
            timestamp: nowTime,
            note: "Candidate confirmed approval workflow. Awaiting resume generation pipeline.",
          },
        ],
      };

      const notification: NotificationItem = {
        id: `notif-accept-${job.id}`,
        category: "job",
        title: `Opportunity accepted — ${job.companyName}`,
        message: `${job.jobTitle} added to My Applications (Resume generation pending).`,
        relativeTime: "Just now",
        read: false,
        actionLabel: "Track Application",
        actionHref: "/applications",
      };

      result = { created: true, application: createdApp };

      return {
        ...prev,
        applications: [createdApp, ...prev.applications],
        notifications: [notification, ...prev.notifications],
      };
    });
    return result;
  }, []);

  const updateApplicationStatus = React.useCallback(
    (appId: string, nextStatus: ApplicationStatus, note?: string) => {
      setBundle((prev) => {
        if (!prev || prev.connectionState !== "online") return prev;
        return {
          ...prev,
          applications: prev.applications.map((app) => {
            if (app.id !== appId || app.status === nextStatus) return app;
            const today = new Date().toISOString().slice(0, 10);
            return {
              ...app,
              status: nextStatus,
              appliedDate: nextStatus === "Applied" && !app.appliedDate ? today : app.appliedDate,
              lastUpdated: "Just now",
              history: [
                ...app.history,
                {
                  id: `hist-${Date.now()}`,
                  status: nextStatus,
                  timestamp: "Just now",
                  note: note?.trim() || `Moved status to ${nextStatus}.`,
                },
              ],
            };
          }),
        };
      });
    },
    []
  );

  const addFollowUp = React.useCallback(
    (appId: string, payload: { title: string; dueDate: string; notes: string }) => {
      setBundle((prev) => {
        if (!prev) return prev;
        const item: FollowUpReminder = {
          id: `fu-${Date.now()}`,
          title: payload.title.trim(),
          dueDate: payload.dueDate,
          completed: false,
          notes: payload.notes.trim(),
        };
        return {
          ...prev,
          applications: prev.applications.map((app) =>
            app.id === appId
              ? { ...app, lastUpdated: "Just now", followUps: [...app.followUps, item] }
              : app
          ),
        };
      });
    },
    []
  );

  const toggleFollowUp = React.useCallback((appId: string, followUpId: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === appId
            ? {
                ...app,
                lastUpdated: "Just now",
                followUps: app.followUps.map((f) =>
                  f.id === followUpId ? { ...f, completed: !f.completed } : f
                ),
              }
            : app
        ),
      };
    });
  }, []);

  const updateApplicationNotes = React.useCallback((appId: string, notes: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === appId ? { ...app, notes, lastUpdated: "Just now" } : app
        ),
      };
    });
  }, []);

  const markAllNotificationsRead = React.useCallback(() => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      };
    });
  }, []);

  const toggleNotificationRead = React.useCallback((id: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: !n.read } : n)),
      };
    });
  }, []);

  const toggleCompareJob = React.useCallback((jobId: string) => {
    let outcome: { added: boolean; limitReached?: boolean } = { added: false };
    setCompareJobIds((prev) => {
      if (prev.includes(jobId)) {
        outcome = { added: false };
        return prev.filter((id) => id !== jobId);
      }
      if (prev.length >= 3) {
        outcome = { added: false, limitReached: true };
        return prev;
      }
      outcome = { added: true };
      return [...prev, jobId];
    });
    return outcome;
  }, []);

  return (
    <OpportunitySessionContext.Provider
      value={{
        bundle,
        scenarios,
        hydrateScenarios,
        switchScenario,
        toggleSave,
        removeSaved,
        updateSavedDetails,
        rejectJob,
        restoreRejectedJob,
        markViewed,
        reportExpired,
        addManualJob,
        toggleSourceEnabled,
        acceptOpportunity,
        updateApplicationStatus,
        addFollowUp,
        toggleFollowUp,
        updateApplicationNotes,
        markAllNotificationsRead,
        toggleNotificationRead,
        approvalJob,
        openApprovalForJob: setApprovalJob,
        closeApprovalDialog: () => setApprovalJob(null),
        compareJobIds,
        toggleCompareJob,
        clearCompareJobs: () => setCompareJobIds([]),
      }}
    >
      {children}
    </OpportunitySessionContext.Provider>
  );
}

export function useOpportunitySession(
  initialScenarios?: Record<OpportunityScenarioId, OpportunityWorkspaceBundle>
) {
  const ctx = React.useContext(OpportunitySessionContext);
  if (!ctx) {
    throw new Error("useOpportunitySession must be used within OpportunitySessionProvider");
  }

  React.useEffect(() => {
    if (initialScenarios && !ctx.scenarios) {
      ctx.hydrateScenarios(initialScenarios);
    }
  }, [initialScenarios, ctx]);

  const activeBundle = ctx.bundle ?? initialScenarios?.active ?? null;

  return {
    ...ctx,
    bundle: activeBundle,
  };
}

export function projectDashboardJobsFromBundle(
  bundle: OpportunityWorkspaceBundle | null
): JobOpportunity[] {
  if (!bundle) return [];
  const rejected = new Set(bundle.rejectedJobIds);
  return bundle.jobs
    .filter((job) => !rejected.has(job.id) && !job.isExpired)
    .map((job) => ({
      id: job.id,
      companyInitials: job.companyInitials,
      companyName: job.companyName,
      jobTitle: job.jobTitle,
      location: job.location,
      employmentType: job.employmentType,
      workArrangement: job.workArrangement,
      salaryRange: job.salaryDisplay,
      matchPercentage: job.matchPercentage ?? 0,
      matchingSkills: job.matchingSkills,
      missingSkills: job.missingSkills,
      source:
        job.sourcePlatform === "LinkedIn" ||
        job.sourcePlatform === "Telegram" ||
        job.sourcePlatform === "WhatsApp"
          ? job.sourcePlatform
          : "Other",
      postedDate: job.postedDate,
      postedSortOrder: job.postedDaysAgo + 1,
      saved: Boolean(bundle.savedJobs[job.id]),
      description: job.description,
      responsibilities: job.responsibilities,
      requiredQualifications: job.mandatoryQualifications,
      matchExplanation: job.matchExplanation,
    }));
}
