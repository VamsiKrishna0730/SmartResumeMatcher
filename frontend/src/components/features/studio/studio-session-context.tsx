"use client";

import * as React from "react";

import {
  createEditedPendingVersion,
  createRegeneratedPendingVersion,
} from "@/lib/studio/release-eligibility";
import type {
  LayoutFocusId,
  ReleasedResumeContent,
  ResumeTypeId,
  StudioResumeRecord,
  StudioScenarioId,
  StudioWorkspaceBundle,
} from "@/lib/studio/types";

interface StudioSessionContextValue {
  bundle: StudioWorkspaceBundle | null;
  scenarios: Record<StudioScenarioId, StudioWorkspaceBundle> | null;
  hydrateScenarios: (data: Record<StudioScenarioId, StudioWorkspaceBundle>) => void;
  switchScenario: (scenario: StudioScenarioId) => void;
  selectedResumeId: string | null;
  setSelectedResumeId: (id: string | null) => void;
  resolveMissingInfo: (
    resumeId: string,
    requestId: string,
    status: "confirmed" | "optional_unavailable",
    candidateInput?: string
  ) => void;
  updateResumeStructure: (
    resumeId: string,
    resumeType: ResumeTypeId,
    layoutFocus: LayoutFocusId
  ) => void;
  queueNewResumeDraft: (payload: {
    targetJobId: string;
    targetCompany: string;
    targetRole: string;
    resumeType: ResumeTypeId;
    layoutFocus: LayoutFocusId;
  }) => StudioResumeRecord;
  queueRoasterFindingForImprover: (resumeId: string, findingId: string) => void;
  grantExternalAtsConsent: (resumeId: string) => void;
  createEditedVersionInSession: (
    resumeId: string,
    updatedContent: ReleasedResumeContent,
    reason: string
  ) => void;
  requestRegenerationInSession: (resumeId: string, reason: string) => void;
  restorePreviousValidatedVersion: (resumeId: string, versionNumber: string) => boolean;
}

const StudioSessionContext = React.createContext<StudioSessionContextValue | null>(null);

export function StudioSessionProvider({ children }: { children: React.ReactNode }) {
  const [scenarios, setScenarios] = React.useState<Record<
    StudioScenarioId,
    StudioWorkspaceBundle
  > | null>(null);
  const [bundle, setBundle] = React.useState<StudioWorkspaceBundle | null>(null);
  const [selectedResumeId, setSelectedResumeId] = React.useState<string | null>("res-aurora-v3");

  const hydrateScenarios = React.useCallback(
    (data: Record<StudioScenarioId, StudioWorkspaceBundle>) => {
      setScenarios((prev) => prev ?? data);
      setBundle((prev) => prev ?? data.active);
    },
    []
  );

  const switchScenario = React.useCallback(
    (scenario: StudioScenarioId) => {
      if (!scenarios) return;
      const next = scenarios[scenario] ?? scenarios.active;
      setBundle(next);
      setSelectedResumeId(next.resumes[0]?.id ?? null);
    },
    [scenarios]
  );

  const resolveMissingInfo = React.useCallback(
    (
      resumeId: string,
      requestId: string,
      status: "confirmed" | "optional_unavailable",
      candidateInput?: string
    ) => {
      setBundle((prev) => {
        if (!prev || prev.connectionState !== "online") return prev;
        return {
          ...prev,
          resumes: prev.resumes.map((res) => {
            if (res.id !== resumeId) return res;
            const nextRequests = res.missingInfoRequests.map((item) =>
              item.id === requestId
                ? {
                    ...item,
                    status,
                    candidateInput: candidateInput?.trim() || item.candidateInput,
                  }
                : item
            );
            const stillPending = nextRequests.filter((i) => i.status === "pending");
            const remainingPlaceholders = stillPending.map((i) => i.placeholderToken);
            return {
              ...res,
              updatedAt: "Just now",
              missingInfoRequests: nextRequests,
              unresolvedPlaceholders: remainingPlaceholders,
              requiredFactsComplete: stillPending.length === 0,
            };
          }),
        };
      });
    },
    []
  );

  const updateResumeStructure = React.useCallback(
    (resumeId: string, resumeType: ResumeTypeId, layoutFocus: LayoutFocusId) => {
      setBundle((prev) => {
        if (!prev || prev.connectionState !== "online") return prev;
        return {
          ...prev,
          resumes: prev.resumes.map((res) =>
            res.id === resumeId ? { ...res, resumeType, layoutFocus, updatedAt: "Just now" } : res
          ),
        };
      });
    },
    []
  );

  const queueNewResumeDraft = React.useCallback(
    (payload: {
      targetJobId: string;
      targetCompany: string;
      targetRole: string;
      resumeType: ResumeTypeId;
      layoutFocus: LayoutFocusId;
    }): StudioResumeRecord => {
      const id = `res-${payload.targetJobId}-${Date.now()}`;
      const slug = payload.targetCompany.replace(/[^a-zA-Z0-9]+/g, "_");
      const created: StudioResumeRecord = {
        id,
        title: `${slug}_${payload.resumeType}_v1`,
        targetJobId: payload.targetJobId,
        targetCompany: payload.targetCompany,
        targetRole: payload.targetRole,
        resumeType: payload.resumeType,
        layoutFocus: payload.layoutFocus,
        createdAt: new Date().toISOString().slice(0, 10),
        updatedAt: "Just now",
        currentVersion: "v1",
        validationStatus: "Generating",
        candidateAccepted: true,
        candidateConsentGiven: false,
        requiredFactsComplete: true,
        factualVerificationPassed: true,
        formattingVerificationPassed: false,
        unresolvedPlaceholders: [],
        hasReleaseBlockingRoasterIssue: false,
        requiredProviderIds: ["ats-provider-a", "ats-provider-b", "ats-provider-c"],
        atsResults: [
          {
            providerId: "ats-provider-a",
            providerLabel: "External ATS Provider 1 (Awaiting configuration)",
            configured: false,
            availability: "Awaiting URL Configuration",
            submissionStatus: "Not submitted",
            status: "Awaiting configuration",
            score: null,
            minRequiredScore: 80,
            lastChecked: "Not checked",
            attemptCount: 0,
            resumeVersion: "v1",
            targetJobId: payload.targetJobId,
            failureReason: "External provider URLs configured in ATS integration milestone.",
            retryStatus: null,
          },
          {
            providerId: "ats-provider-b",
            providerLabel: "External ATS Provider 2 (Awaiting configuration)",
            configured: false,
            availability: "Awaiting URL Configuration",
            submissionStatus: "Not submitted",
            status: "Awaiting candidate consent",
            score: null,
            minRequiredScore: 80,
            lastChecked: "Not checked",
            attemptCount: 0,
            resumeVersion: "v1",
            targetJobId: payload.targetJobId,
            failureReason: null,
            retryStatus: null,
          },
          {
            providerId: "ats-provider-c",
            providerLabel: "External ATS Provider 3 (Awaiting configuration)",
            configured: false,
            availability: "Awaiting URL Configuration",
            submissionStatus: "Not submitted",
            status: "Awaiting configuration",
            score: null,
            minRequiredScore: 80,
            lastChecked: "Not checked",
            attemptCount: 0,
            resumeVersion: "v1",
            targetJobId: payload.targetJobId,
            failureReason: null,
            retryStatus: null,
          },
        ],
        roasterFindings: [],
        missingInfoRequests: [],
        generationSteps: [
          {
            order: 1,
            label: "Reading job requirements",
            status: "Completed",
            detail: "Accepted opportunity parameters queued.",
          },
          {
            order: 2,
            label: "Retrieving Career Memory",
            status: "Pending",
            detail: "ChromaDB semantic retrieval connects in backend integration.",
          },
          {
            order: 3,
            label: "Verifying candidate information",
            status: "Pending",
            detail: "Factual guard pending.",
          },
          {
            order: 4,
            label: "Selecting resume structure",
            status: "Completed",
            detail: `${payload.resumeType} • ${payload.layoutFocus} abstract structure selected.`,
          },
          {
            order: 5,
            label: "Generating personalized content",
            status: "Pending",
            detail:
              "Awaiting cyclic AI provider execution (OpenRouter -> Groq AI -> Cerebras -> Cloudflare Workers AI).",
          },
          {
            order: 6,
            label: "Running Resume Roaster",
            status: "Pending",
            detail: "Queued after initial draft.",
          },
          {
            order: 7,
            label: "Identifying weaknesses",
            status: "Pending",
            detail: "Queued.",
          },
          {
            order: 8,
            label: "Improving resume content",
            status: "Pending",
            detail: "Queued.",
          },
          {
            order: 9,
            label: "Rechecking factual accuracy",
            status: "Pending",
            detail: "Queued.",
          },
          {
            order: 10,
            label: "Optimizing one-page formatting",
            status: "Pending",
            detail: "Single-column A4/Letter verification pending.",
          },
          {
            order: 11,
            label: "Checking external ATS platforms",
            status: "Pending",
            detail: "Requires >= 80% on every configured external ATS provider.",
          },
          {
            order: 12,
            label: "Preparing validated resume",
            status: "Pending",
            detail: "Locked until external validation completes.",
          },
        ],
        versions: [
          {
            versionNumber: "v1",
            createdAt: "Just now",
            targetJobId: payload.targetJobId,
            targetRole: payload.targetRole,
            targetCompany: payload.targetCompany,
            modificationReason: "Candidate approved draft queue",
            validationStatus: "Generating",
            previousVersionRef: null,
            candidateApprovalStatus: "Approved",
            externalValidationSummary: null,
            releasedContent: null,
          },
        ],
        releasedContent: null,
      };

      setBundle((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          resumes: [created, ...prev.resumes],
        };
      });
      setSelectedResumeId(created.id);
      return created;
    },
    []
  );

  const queueRoasterFindingForImprover = React.useCallback(
    (resumeId: string, findingId: string) => {
      setBundle((prev) => {
        if (!prev || prev.connectionState !== "online") return prev;
        return {
          ...prev,
          resumes: prev.resumes.map((res) =>
            res.id !== resumeId
              ? res
              : {
                  ...res,
                  roasterFindings: res.roasterFindings.map((f) =>
                    f.id === findingId ? { ...f, resolutionStatus: "queued-for-improver" } : f
                  ),
                }
          ),
        };
      });
    },
    []
  );

  const grantExternalAtsConsent = React.useCallback((resumeId: string) => {
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      return {
        ...prev,
        resumes: prev.resumes.map((res) =>
          res.id !== resumeId
            ? res
            : {
                ...res,
                candidateConsentGiven: true,
                atsResults: res.atsResults.map((a) =>
                  a.status === "Awaiting candidate consent"
                    ? { ...a, status: "Pending submission", submissionStatus: "Queued" }
                    : a
                ),
              }
        ),
      };
    });
  }, []);

  const createEditedVersionInSession = React.useCallback(
    (resumeId: string, updatedContent: ReleasedResumeContent, reason: string) => {
      setBundle((prev) => {
        if (!prev || prev.connectionState !== "online") return prev;
        return {
          ...prev,
          resumes: prev.resumes.map((res) =>
            res.id === resumeId ? createEditedPendingVersion(res, updatedContent, reason) : res
          ),
        };
      });
    },
    []
  );

  const requestRegenerationInSession = React.useCallback((resumeId: string, reason: string) => {
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      return {
        ...prev,
        resumes: prev.resumes.map((res) =>
          res.id === resumeId ? createRegeneratedPendingVersion(res, reason) : res
        ),
      };
    });
  }, []);

  const restorePreviousValidatedVersion = React.useCallback(
    (resumeId: string, versionNumber: string): boolean => {
      let restored = false;
      setBundle((prev) => {
        if (!prev || prev.connectionState !== "online") return prev;
        return {
          ...prev,
          resumes: prev.resumes.map((res) => {
            if (res.id !== resumeId) return res;
            const targetVer = res.versions.find(
              (v) => v.versionNumber === versionNumber && v.releasedContent !== null
            );
            if (!targetVer || !targetVer.releasedContent) return res;
            restored = true;
            return {
              ...res,
              currentVersion: targetVer.versionNumber,
              validationStatus: targetVer.validationStatus,
              releasedContent: targetVer.releasedContent,
              updatedAt: "Restored validated baseline",
            };
          }),
        };
      });
      return restored;
    },
    []
  );

  return (
    <StudioSessionContext.Provider
      value={{
        bundle,
        scenarios,
        hydrateScenarios,
        switchScenario,
        selectedResumeId,
        setSelectedResumeId,
        resolveMissingInfo,
        updateResumeStructure,
        queueNewResumeDraft,
        queueRoasterFindingForImprover,
        grantExternalAtsConsent,
        createEditedVersionInSession,
        requestRegenerationInSession,
        restorePreviousValidatedVersion,
      }}
    >
      {children}
    </StudioSessionContext.Provider>
  );
}

export function useStudioSession(
  initialScenarios?: Record<StudioScenarioId, StudioWorkspaceBundle>
) {
  const ctx = React.useContext(StudioSessionContext);
  if (!ctx) {
    throw new Error("useStudioSession must be used within StudioSessionProvider");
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
