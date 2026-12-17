"use client";

import * as React from "react";

import type { NotificationItem } from "@/lib/dashboard/types";
import type {
  AssistantConversation,
  AssistantInteractionState,
  ConsentToggles,
  NotificationPreferencesState,
  SystemNotification,
  SystemScenarioId,
  SystemSettingsState,
  SystemWorkspaceBundle,
} from "@/lib/system/types";

interface SystemSessionContextValue {
  bundle: SystemWorkspaceBundle | null;
  scenarios: Record<SystemScenarioId, SystemWorkspaceBundle> | null;
  hydrateScenarios: (data: Record<SystemScenarioId, SystemWorkspaceBundle>) => void;
  switchScenario: (scenario: SystemScenarioId) => void;
  markNotificationRead: (id: string, read: boolean) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  updateNotificationPrefs: (updater: Partial<NotificationPreferencesState>) => void;
  activeConversationId: string | null;
  setActiveConversationId: (id: string | null) => void;
  createConversation: (title?: string) => AssistantConversation;
  renameConversation: (id: string, title: string) => void;
  deleteConversation: (id: string) => void;
  clearConversationMessages: (id: string) => void;
  togglePinConversation: (id: string) => void;
  setConversationContext: (
    id: string,
    payload: { contextJobId?: string | null; contextResumeId?: string | null }
  ) => void;
  sendAssistantMessage: (conversationId: string, prompt: string, unavailable: boolean) => void;
  setConversationState: (conversationId: string, state: AssistantInteractionState) => void;
  updateSettings: (updater: (prev: SystemSettingsState) => SystemSettingsState) => void;
  toggleConsent: (key: keyof ConsentToggles, granted: boolean) => void;
  signOutOtherSessions: () => void;
  toShellNotifications: () => NotificationItem[];
}

const SystemSessionContext = React.createContext<SystemSessionContextValue | null>(null);

export function SystemSessionProvider({ children }: { children: React.ReactNode }) {
  const [scenarios, setScenarios] = React.useState<Record<
    SystemScenarioId,
    SystemWorkspaceBundle
  > | null>(null);
  const [bundle, setBundle] = React.useState<SystemWorkspaceBundle | null>(null);
  const [activeConversationId, setActiveConversationId] = React.useState<string | null>(null);

  const hydrateScenarios = React.useCallback(
    (data: Record<SystemScenarioId, SystemWorkspaceBundle>) => {
      setScenarios((prev) => prev ?? data);
      setBundle((prev) => prev ?? data.active);
    },
    []
  );

  const switchScenario = React.useCallback(
    (scenario: SystemScenarioId) => {
      if (!scenarios) return;
      const next = scenarios[scenario] ?? scenarios.active;
      setBundle(next);
      setActiveConversationId(null);
    },
    [scenarios]
  );

  const markNotificationRead = React.useCallback((id: string, read: boolean) => {
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      return {
        ...prev,
        notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read } : n)),
      };
    });
  }, []);

  const markAllNotificationsRead = React.useCallback(() => {
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      return {
        ...prev,
        notifications: prev.notifications.map((n) => ({ ...n, read: true })),
      };
    });
  }, []);

  const dismissNotification = React.useCallback((id: string) => {
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      return {
        ...prev,
        notifications: prev.notifications.filter((n) => n.id !== id),
      };
    });
  }, []);

  const updateNotificationPrefs = React.useCallback(
    (updater: Partial<NotificationPreferencesState>) => {
      setBundle((prev) => {
        if (!prev || prev.connectionState !== "online") return prev;
        return {
          ...prev,
          notificationPrefs: { ...prev.notificationPrefs, ...updater },
        };
      });
    },
    []
  );

  const createConversation = React.useCallback((title?: string): AssistantConversation => {
    const conv: AssistantConversation = {
      id: `conv-${Date.now()}`,
      title: title?.trim() || "New Career Conversation",
      pinned: false,
      updatedAt: "Just now",
      state: "Idle",
      contextJobId: null,
      contextResumeId: null,
      messages: [],
    };
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        conversations: [conv, ...prev.conversations],
      };
    });
    setActiveConversationId(conv.id);
    return conv;
  }, []);

  const renameConversation = React.useCallback((id: string, title: string) => {
    if (!title.trim()) return;
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id === id ? { ...c, title: title.trim() } : c
        ),
      };
    });
  }, []);

  const deleteConversation = React.useCallback((id: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        conversations: prev.conversations.filter((c) => c.id !== id),
      };
    });
    setActiveConversationId((cur) => (cur === id ? null : cur));
  }, []);

  const clearConversationMessages = React.useCallback((id: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id === id ? { ...c, messages: [], state: "Idle" } : c
        ),
      };
    });
  }, []);

  const togglePinConversation = React.useCallback((id: string) => {
    setBundle((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        conversations: prev.conversations.map((c) =>
          c.id === id ? { ...c, pinned: !c.pinned } : c
        ),
      };
    });
  }, []);

  const setConversationContext = React.useCallback(
    (id: string, payload: { contextJobId?: string | null; contextResumeId?: string | null }) => {
      setBundle((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          conversations: prev.conversations.map((c) => (c.id === id ? { ...c, ...payload } : c)),
        };
      });
    },
    []
  );

  const sendAssistantMessage = React.useCallback(
    (conversationId: string, prompt: string, unavailable: boolean) => {
      const trimmed = prompt.trim();
      if (!trimmed) return;
      setBundle((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          conversations: prev.conversations.map((c) => {
            if (c.id !== conversationId) return c;
            const userMsg = {
              id: `u-${Date.now()}`,
              role: "user" as const,
              text: trimmed,
              timestamp: "Just now",
            };
            const statusNotice = {
              id: `s-${Date.now() + 1}`,
              role: "system-status" as const,
              text: unavailable
                ? "AI provider quota or runtime connectivity is currently unavailable. Cyclic failover checks OpenRouter -> Groq AI -> Cerebras -> Cloudflare Workers AI once connected."
                : "Runtime AI inference is integration-pending. MINI does not generate simulated answers; use the context shortcuts to inspect verified Career Memory, Opportunity matches, or Released Resumes.",
              timestamp: "Just now",
              isFixtureNotice: true,
            };
            return {
              ...c,
              updatedAt: "Just now",
              state: unavailable ? "Temporarily unavailable" : "Completed",
              messages: [...c.messages, userMsg, statusNotice],
            };
          }),
        };
      });
    },
    []
  );

  const setConversationState = React.useCallback(
    (conversationId: string, state: AssistantInteractionState) => {
      setBundle((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          conversations: prev.conversations.map((c) =>
            c.id === conversationId ? { ...c, state } : c
          ),
        };
      });
    },
    []
  );

  const updateSettings = React.useCallback(
    (updater: (prev: SystemSettingsState) => SystemSettingsState) => {
      setBundle((prev) => {
        if (!prev || prev.connectionState !== "online") return prev;
        return {
          ...prev,
          settings: updater(prev.settings),
        };
      });
    },
    []
  );

  const toggleConsent = React.useCallback((key: keyof ConsentToggles, granted: boolean) => {
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      return {
        ...prev,
        settings: {
          ...prev.settings,
          consents: {
            ...prev.settings.consents,
            [key]: granted,
          },
          consentHistory: [
            {
              id: `ch-${Date.now()}`,
              item: key,
              action: granted ? "Granted by candidate" : "Revoked by candidate",
              timestamp: "Just now",
            },
            ...prev.settings.consentHistory,
          ],
        },
      };
    });
  }, []);

  const signOutOtherSessions = React.useCallback(() => {
    setBundle((prev) => {
      if (!prev || prev.connectionState !== "online") return prev;
      return {
        ...prev,
        settings: {
          ...prev.settings,
          security: {
            ...prev.settings.security,
            sessions: prev.settings.security.sessions.filter((s) => s.current),
            recentActivity: [
              {
                id: `act-${Date.now()}`,
                event: "Signed out other preview sessions",
                timestamp: "Just now",
              },
              ...prev.settings.security.recentActivity,
            ],
          },
        },
      };
    });
  }, []);

  const toShellNotifications = React.useCallback((): NotificationItem[] => {
    const items: SystemNotification[] = bundle?.notifications ?? [];
    return items.map((n) => ({
      id: n.id,
      category: n.category,
      title: n.title,
      message: n.message,
      relativeTime: n.relativeTime,
      read: n.read,
      actionLabel: n.actionLabel,
      actionHref: n.actionHref,
    }));
  }, [bundle]);

  return (
    <SystemSessionContext.Provider
      value={{
        bundle,
        scenarios,
        hydrateScenarios,
        switchScenario,
        markNotificationRead,
        markAllNotificationsRead,
        dismissNotification,
        updateNotificationPrefs,
        activeConversationId,
        setActiveConversationId,
        createConversation,
        renameConversation,
        deleteConversation,
        clearConversationMessages,
        togglePinConversation,
        setConversationContext,
        sendAssistantMessage,
        setConversationState,
        updateSettings,
        toggleConsent,
        signOutOtherSessions,
        toShellNotifications,
      }}
    >
      {children}
    </SystemSessionContext.Provider>
  );
}

export function useSystemSession(
  initialScenarios?: Record<SystemScenarioId, SystemWorkspaceBundle>
) {
  const ctx = React.useContext(SystemSessionContext);
  if (!ctx) {
    throw new Error("useSystemSession must be used within SystemSessionProvider");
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

export function useOptionalSystemSession() {
  return React.useContext(SystemSessionContext);
}
