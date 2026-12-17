"use client";

import * as React from "react";
import { AlertCircle, Minimize2, Send, Sparkles, X } from "lucide-react";

import {
  type AssistantVisualState,
  MiniAssistantSymbol,
} from "@/components/brand/mini-assistant-symbol";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export type ExtendedAssistantState = AssistantVisualState | "unavailable";

interface AssistantMessage {
  id: string;
  role: "user" | "system-notice";
  text: string;
}

const SUGGESTED_COMMANDS = [
  "Find relevant jobs.",
  "Explain my job matches.",
  "Update my career memory.",
  "Improve my resume.",
  "Show my resume history.",
  "Explain my ATS report.",
] as const;

interface MiniFloatingAssistantProps {
  apiAvailable?: boolean;
  hidden?: boolean;
}

export function MiniFloatingAssistant({
  apiAvailable = true,
  hidden = false,
}: MiniFloatingAssistantProps) {
  const [open, setOpen] = React.useState(false);
  const [minimized, setMinimized] = React.useState(false);
  const [input, setInput] = React.useState("");
  const [messages, setMessages] = React.useState<AssistantMessage[]>([]);
  const [state, setState] = React.useState<ExtendedAssistantState>(
    apiAvailable ? "idle" : "unavailable"
  );

  React.useEffect(() => {
    setState(apiAvailable ? "idle" : "unavailable");
  }, [apiAvailable]);

  const submitCommand = async (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: prompt,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");

    if (!apiAvailable) {
      setState("unavailable");
      setMessages((prev) => [
        ...prev,
        {
          id: `s-${Date.now()}`,
          role: "system-notice",
          text: "MINI AI Assistant is currently unavailable because runtime API connectivity is offline or degraded.",
        },
      ]);
      return;
    }

    setState("thinking");
    await new Promise((resolve) => setTimeout(resolve, 250));
    setState("unavailable");
    setMessages((prev) => [
      ...prev,
      {
        id: `s-${Date.now() + 1}`,
        role: "system-notice",
        text: "AI provider integration is pending configuration. MINI will answer grounded in verified Career Memory and external ATS reports once runtime AI providers are connected.",
      },
    ]);
  };

  const visualSymbolState: AssistantVisualState = state === "unavailable" ? "idle" : state;

  if (hidden) return null;

  return (
    <div className="fixed bottom-4 right-4 z-drawer flex flex-col items-end gap-3">
      {open && !minimized && (
        <Card
          role="dialog"
          aria-label="MINI AI Assistant Panel"
          className="flex w-[calc(100vw-2rem)] max-w-[400px] flex-col overflow-hidden border-active/40 shadow-elevated"
        >
          <div className="flex items-center justify-between border-b border-border bg-elevated px-4 py-3">
            <div className="flex items-center gap-2.5">
              <MiniAssistantSymbol state={visualSymbolState} size="sm" />
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-display text-sm font-semibold text-foreground">
                    MINI Assistant
                  </p>
                  <Badge variant={state === "unavailable" ? "warning" : "accent"}>
                    {state === "unavailable" ? "Integration Pending" : state}
                  </Badge>
                </div>
                <p className="text-[11px] text-foreground-muted">
                  Grounded in verified Career Memory
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="Minimize assistant"
                onClick={() => setMinimized(true)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground-muted hover:bg-card hover:text-foreground"
              >
                <Minimize2 className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                aria-label="Close assistant"
                onClick={() => setOpen(false)}
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-foreground-muted hover:bg-card hover:text-foreground"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="max-h-72 space-y-3 overflow-y-auto p-4">
            <div className="flex items-start gap-2 rounded-md border border-border bg-secondary p-3 text-xs leading-relaxed text-foreground-secondary">
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-accent-cyan"
                aria-hidden="true"
              />
              <span>
                Runtime AI providers are not connected yet. MINI does not simulate fabricated AI
                answers or unverified career data.
              </span>
            </div>

            {messages.length === 0 ? (
              <div className="space-y-2">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-foreground-muted">
                  Suggested Commands
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_COMMANDS.map((cmd) => (
                    <button
                      key={cmd}
                      type="button"
                      onClick={() => submitCommand(cmd)}
                      className="rounded-md border border-border bg-secondary px-2.5 py-1.5 text-left text-xs text-foreground-secondary transition-colors hover:border-active hover:text-foreground"
                    >
                      {cmd}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`rounded-lg px-3 py-2 text-xs leading-relaxed ${
                      msg.role === "user"
                        ? "ml-8 bg-accent-primary text-accent-foreground"
                        : "mr-4 border border-border bg-secondary text-foreground-secondary"
                    }`}
                  >
                    {msg.text}
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitCommand(input);
            }}
            className="flex items-center gap-2 border-t border-border bg-card p-3"
          >
            <input
              type="text"
              aria-label="Ask MINI Assistant"
              placeholder="Ask about matches, memory, or ATS..."
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="h-9 flex-1 rounded-md border border-border bg-secondary px-3 text-xs text-foreground placeholder:text-foreground-muted focus:border-active focus:outline-none"
            />
            <Button type="submit" size="sm" aria-label="Send message" disabled={!input.trim()}>
              <Send className="h-3.5 w-3.5" />
            </Button>
          </form>
        </Card>
      )}

      {open && minimized && (
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="inline-flex items-center gap-2 rounded-full border border-active bg-elevated px-3.5 py-2 text-xs font-medium text-foreground shadow-elevated"
        >
          <MiniAssistantSymbol state={visualSymbolState} size="sm" />
          <span>MINI Assistant (Minimized)</span>
        </button>
      )}

      {!open && (
        <button
          type="button"
          aria-label="Open MINI AI Assistant"
          onClick={() => {
            setOpen(true);
            setMinimized(false);
          }}
          className="group inline-flex h-12 items-center gap-2.5 rounded-full border border-active/60 bg-elevated px-3.5 shadow-elevated transition-all duration-fast hover:border-active hover:shadow-glow"
        >
          <MiniAssistantSymbol state={visualSymbolState} size="sm" />
          <span className="hidden items-center gap-1.5 text-xs font-medium text-foreground sm:inline-flex">
            <Sparkles className="h-3.5 w-3.5 text-accent-cyan" aria-hidden="true" />
            Ask MINI
          </span>
        </button>
      )}
    </div>
  );
}
