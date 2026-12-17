"use client";

import * as React from "react";

import type {
  AnswerLibraryCategory,
  AnswerLibraryEntry,
  ApplyAgentPreferences,
  ApplyAgentScenarioId,
  ApplyAgentWorkspaceBundle,
  DetectedApplicationContext,
} from "@/lib/apply-agent/types";

interface ApplyAgentSessionContextValue {
  bundle: ApplyAgentWorkspaceBundle | null;
  scenarios: Record<ApplyAgentScenarioId, ApplyAgentWorkspaceBundle> | null;
  hydrateScenarios: (data: Record<ApplyAgentScenarioId, ApplyAgentWorkspaceBundle>) => void;
  switchScenario: (scenario: ApplyAgentScenarioId) => void;
  openApplicationForm: () => void;
  selectDetectedJob: (job: Partial<DetectedApplicationContext>) => void;
  triggerAutofill: () => void;
  selectResume: (resumeId: string) => void;
  updateField: (
    fieldId: string,
    value: string,
    nextStatus?: "Filled" | "Verified" | "User corrected" | "Missing"
  ) => void;
  confirmField: (fieldId: string) => void;
  addAnswerLibraryEntry: (payload: {
    question: string;
    answer: string;
    category: AnswerLibraryCategory;
    sensitiveDeclaration: boolean;
    reusePermitted: boolean;
  }) => void;
  updateAnswerLibraryEntry: (id: string, patch: Partial<AnswerLibraryEntry>) => void;
  deleteAnswerLibraryEntry: (id: string) => void;
  updatePreferences: (patch: Partial<ApplyAgentPreferences>) => void;
}

const ApplyAgentSessionContext = React.createContext<ApplyAgentSessionContextValue | null>(null);

export function ApplyAgentSessionProvider({ children }: { children: React.ReactNode }) {
  const [scenarios, setScenarios] = React.useState<Record<
    ApplyAgentScenarioId,
    ApplyAgentWorkspaceBundle
  > | null>(null);
  const [bundle, setBundle] = React.useState<ApplyAgentWorkspaceBundle | null>(null);

  const hydrateScenarios = React.useCallback(
    (data: Record<ApplyAgentScenarioId, ApplyAgentWorkspaceBundle>) => {
      setScenarios((prev) => prev ?? data);
      setBundle((prev) => prev ?? data["complete-profile"]);
    },
    []
  );

  const switchScenario = React.useCallback(
    (scenario: ApplyAgentScenarioId) => {
      if (!scenarios) return;
      const target = scenarios[scenario] ?? scenarios["complete-profile"];
      setBundle((prev) => ({
        ...target,
        answerLibrary: prev?.answerLibrary ?? target.answerLibrary,
        preferences: prev?.preferences ?? target.preferences,
      }));
    },
    [scenarios]
  );

  const openApplicationForm = React.useCallback(() => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        detectedJob: { ...prev.detectedJob, applicationFormOpened: true },
      };
    });
  }, []);

  const selectDetectedJob = React.useCallback((job: Partial<DetectedApplicationContext>) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        autofillTriggered: false,
        detectedJob: { ...prev.detectedJob, ...job },
      };
    });
  }, []);

  const triggerAutofill = React.useCallback(() => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        autofillTriggered: true,
        fields: prev.fields.map((f) => {
          if (f.status === "Verified") {
            return { ...f, status: "Filled" };
          }
          return f;
        }),
      };
    });
  }, []);

  const selectResume = React.useCallback((resumeId: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        selectedResumeId: resumeId,
      };
    });
  }, []);

  const updateField = React.useCallback(
    (
      fieldId: string,
      value: string,
      nextStatus: "Filled" | "Verified" | "User corrected" | "Missing" = "User corrected"
    ) => {
      setBundle((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          fields: prev.fields.map((f) =>
            f.id === fieldId
              ? {
                  ...f,
                  value,
                  status: value.trim() ? nextStatus : "Missing",
                }
              : f
          ),
        };
      });
    },
    []
  );

  const confirmField = React.useCallback((fieldId: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        fields: prev.fields.map((f) => (f.id === fieldId ? { ...f, status: "Verified" } : f)),
      };
    });
  }, []);

  const addAnswerLibraryEntry = React.useCallback(
    (payload: {
      question: string;
      answer: string;
      category: AnswerLibraryCategory;
      sensitiveDeclaration: boolean;
      reusePermitted: boolean;
    }) => {
      setBundle((prev) => {
        if (!prev) return prev;
        const nextEntry: AnswerLibraryEntry = {
          id: `ans-${Date.now()}`,
          question: payload.question.trim(),
          answer: payload.answer.trim(),
          category: payload.category,
          sensitiveDeclaration: payload.sensitiveDeclaration,
          reusePermitted: payload.sensitiveDeclaration ? false : payload.reusePermitted,
          confirmedForReuse: !payload.sensitiveDeclaration && payload.reusePermitted,
          verified: true,
          lastUpdated: new Date().toISOString().slice(0, 10),
        };
        return {
          ...prev,
          answerLibrary: [nextEntry, ...prev.answerLibrary],
        };
      });
    },
    []
  );

  const updateAnswerLibraryEntry = React.useCallback(
    (id: string, patch: Partial<AnswerLibraryEntry>) => {
      setBundle((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          answerLibrary: prev.answerLibrary.map((entry) =>
            entry.id === id
              ? {
                  ...entry,
                  ...patch,
                  lastUpdated: new Date().toISOString().slice(0, 10),
                }
              : entry
          ),
        };
      });
    },
    []
  );

  const deleteAnswerLibraryEntry = React.useCallback((id: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        answerLibrary: prev.answerLibrary.filter((entry) => entry.id !== id),
      };
    });
  }, []);

  const updatePreferences = React.useCallback((patch: Partial<ApplyAgentPreferences>) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        preferences: { ...prev.preferences, ...patch },
      };
    });
  }, []);

  return (
    <ApplyAgentSessionContext.Provider
      value={{
        bundle,
        scenarios,
        hydrateScenarios,
        switchScenario,
        openApplicationForm,
        selectDetectedJob,
        triggerAutofill,
        selectResume,
        updateField,
        confirmField,
        addAnswerLibraryEntry,
        updateAnswerLibraryEntry,
        deleteAnswerLibraryEntry,
        updatePreferences,
      }}
    >
      {children}
    </ApplyAgentSessionContext.Provider>
  );
}

export function useApplyAgentSession(
  initialScenarios?: Record<ApplyAgentScenarioId, ApplyAgentWorkspaceBundle>
) {
  const ctx = React.useContext(ApplyAgentSessionContext);
  if (!ctx) {
    throw new Error("useApplyAgentSession must be used within ApplyAgentSessionProvider");
  }

  React.useEffect(() => {
    if (initialScenarios && !ctx.scenarios) {
      ctx.hydrateScenarios(initialScenarios);
    }
  }, [initialScenarios, ctx]);

  const activeBundle = ctx.bundle ?? initialScenarios?.["complete-profile"] ?? null;

  return {
    ...ctx,
    bundle: activeBundle,
  };
}

export function useOptionalApplyAgentSession() {
  return React.useContext(ApplyAgentSessionContext);
}
