"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  Activity,
  Briefcase,
  CheckCircle2,
  FileCheck2,
  FolderOpen,
  RefreshCw,
  Server,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import { z } from "zod";

import {
  type AssistantVisualState,
  MiniAssistantSymbol,
} from "@/components/brand/mini-assistant-symbol";
import { MiniLogo } from "@/components/brand/mini-logo";
import { EmptyState } from "@/components/feedback/empty-state";
import { ErrorState } from "@/components/feedback/error-state";
import { LoadingState } from "@/components/feedback/loading-state";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckboxField } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { MetricCard } from "@/components/ui/metric-card";
import { NotificationIndicator } from "@/components/ui/notification-indicator";
import { PasswordInput } from "@/components/ui/password-input";
import { ProgressBar } from "@/components/ui/progress";
import { ProgressRing } from "@/components/ui/progress-ring";
import { SelectField } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ApiClientError } from "@/lib/api/client";
import { fetchBackendHealth } from "@/lib/api/health";

const previewFormSchema = z.object({
  email: z.string().email("Enter a valid email address."),
  password: z.string().min(8, "Password must be at least 8 characters."),
  workArrangement: z.string().min(1, "Select an arrangement."),
  consentGranted: z.boolean().refine((val) => val, {
    message: "Explicit consent is required.",
  }),
});

type PreviewFormValues = z.infer<typeof previewFormSchema>;

const SAMPLE_SERIES = [
  { label: "Mon", value: 4 },
  { label: "Tue", value: 7 },
  { label: "Wed", value: 6 },
  { label: "Thu", value: 11 },
  { label: "Fri", value: 14 },
];

export function DesignSystemPreview() {
  const { notify } = useToast();
  const [assistantState, setAssistantState] = React.useState<AssistantVisualState>("idle");
  const [simulateError, setSimulateError] = React.useState(false);

  const healthQuery = useQuery({
    queryKey: ["backend-health"],
    queryFn: ({ signal }) => fetchBackendHealth(signal),
    retry: false,
  });

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PreviewFormValues>({
    resolver: zodResolver(previewFormSchema),
    defaultValues: {
      email: "ganesh@mini.example",
      password: "secure-password-123",
      workArrangement: "remote",
      consentGranted: true,
    },
  });

  const onSubmit = (values: PreviewFormValues) => {
    notify({
      tone: "success",
      title: "Form validation passed",
      description: `Validated preferences for ${values.email} (${values.workArrangement}).`,
    });
  };

  return (
    <div className="min-h-screen bg-canvas bg-hero-aura">
      <header className="sticky top-0 z-sticky border-b border-border bg-topbar backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <MiniLogo />
            <Badge variant="accent">Dev Preview Only</Badge>
          </div>
          <div className="flex items-center gap-2.5">
            <ThemeSwitcher />
            <NotificationIndicator
              count={3}
              onClick={() =>
                notify({
                  tone: "info",
                  title: "Notification indicator verified",
                  description: "Toast & unread count badge active.",
                })
              }
            />
            <Avatar initials="GR" alt="Ganesh Rao" />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="p-6 lg:col-span-8">
            <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
              <div className="space-y-2">
                <p className="font-mono text-xs uppercase tracking-wider text-accent-secondary">
                  MINI Design System
                </p>
                <h1 className="font-display text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                  Tokens, Components & Live Backend Health
                </h1>
                <p className="max-w-2xl text-sm text-foreground-secondary">
                  Verify Midnight Aurora, Lavender Cloud, and Obsidian Intelligence tokens,
                  accessible form primitives, responsive grids, and FastAPI connectivity.
                </p>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Button
                    onClick={() =>
                      notify({
                        tone: "success",
                        title: "Primary action triggered",
                        description: "Motion, focus ring, and toast pipeline active.",
                      })
                    }
                  >
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    Trigger Toast
                  </Button>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="secondary">Open Modal Dialog</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Accessible Modal Surface</DialogTitle>
                        <DialogDescription>
                          Verifies keyboard focus trap, escape dismissal, and elevated theme tokens.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="mt-4 flex justify-end gap-2">
                        <Button
                          variant="outline"
                          onClick={() =>
                            notify({
                              tone: "info",
                              title: "Modal action verified",
                            })
                          }
                        >
                          Confirm
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </div>

              <div className="flex flex-col items-center gap-3 rounded-lg border border-border bg-elevated p-4">
                <MiniAssistantSymbol state={assistantState} size="lg" />
                <div className="flex flex-wrap justify-center gap-1.5">
                  {(["idle", "thinking", "processing", "success"] as const).map((state) => (
                    <Button
                      key={state}
                      size="sm"
                      variant={assistantState === state ? "primary" : "ghost"}
                      onClick={() => setAssistantState(state)}
                    >
                      {state}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <Card className="flex flex-col justify-between p-6 lg:col-span-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-foreground-muted">Brand Variations</span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Badge variant="neutral">SVG</Badge>
                  </TooltipTrigger>
                  <TooltipContent>Scalable vector mark with zero raster assets</TooltipContent>
                </Tooltip>
              </div>
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div className="flex items-center justify-center rounded-md border border-border bg-secondary p-3">
                  <MiniLogo variant="full" tone="brand" />
                </div>
                <div className="flex items-center justify-center rounded-md border border-border bg-secondary p-3 text-foreground">
                  <MiniLogo variant="compact" tone="monochrome" />
                </div>
              </div>
            </div>
            <ProgressBar value={92} label="Illustrative Completeness Bar" className="mt-4" />
          </Card>
        </section>

        <h2 className="sr-only">Design System Metrics and Component Showcase</h2>
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <MetricCard
            title="Profile Completion"
            value="92%"
            subtitle="Illustrative preview metric"
            icon={UserCheck}
            accessory={<ProgressRing value={92} size={44} strokeWidth={4} />}
          />
          <MetricCard
            title="Matched Opportunities"
            value={14}
            subtitle="Across configured sources"
            icon={Briefcase}
          />
          <MetricCard
            title="Validated Resumes"
            value={4}
            subtitle="Minimum 80% external ATS"
            icon={FileCheck2}
            accessory={<ProgressRing value={86} size={44} strokeWidth={4} tone="success" />}
          />
          <MetricCard
            title="Active Applications"
            value={5}
            subtitle="Illustrative tracker count"
            icon={Activity}
          />
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Backend Health Connectivity</CardTitle>
              <CardDescription>
                Live typed fetch to FastAPI <code>/api/v1/health</code> reporting configured vs.
                unconfigured subsystems honestly.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Server className="h-4 w-4 text-accent-cyan" aria-hidden="true" />
                  <span className="text-sm font-medium text-foreground">
                    {healthQuery.isPending
                      ? "Checking backend..."
                      : healthQuery.isError
                        ? "Backend unreachable"
                        : `${healthQuery.data.service} (${healthQuery.data.environment})`}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => healthQuery.refetch()}
                  isLoading={healthQuery.isFetching}
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Refresh
                </Button>
              </div>

              {healthQuery.isPending && <LoadingState rows={3} />}

              {healthQuery.isError && (
                <ErrorState
                  title="Backend connection failed"
                  code={
                    healthQuery.error instanceof ApiClientError
                      ? healthQuery.error.code
                      : "network_error"
                  }
                  message={
                    healthQuery.error instanceof Error
                      ? healthQuery.error.message
                      : "Could not reach backend."
                  }
                  onRetry={() => healthQuery.refetch()}
                />
              )}

              {healthQuery.isSuccess && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Object.entries(healthQuery.data.services).map(([name, info]) => (
                    <div
                      key={name}
                      className="flex items-center justify-between rounded-md border border-border bg-secondary px-3 py-2"
                    >
                      <span className="font-mono text-xs text-foreground">{name}</span>
                      <Badge
                        variant={
                          info.status === "healthy"
                            ? "success"
                            : info.status === "configured"
                              ? "info"
                              : info.status === "unavailable"
                                ? "error"
                                : "warning"
                        }
                      >
                        {info.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Validated Form Controls (RHF + Zod)</CardTitle>
              <CardDescription>
                Consistent heights, accessible labels, password toggle, select, and checkbox.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Input
                  label="Candidate Email"
                  placeholder="candidate@example.com"
                  error={errors.email?.message}
                  {...register("email")}
                />
                <PasswordInput
                  label="Password"
                  error={errors.password?.message}
                  {...register("password")}
                />
                <Controller
                  name="workArrangement"
                  control={control}
                  render={({ field }) => (
                    <SelectField
                      label="Work Arrangement"
                      value={field.value}
                      onValueChange={field.onChange}
                      options={[
                        { value: "remote", label: "Remote" },
                        { value: "hybrid", label: "Hybrid" },
                        { value: "onsite", label: "On-site" },
                      ]}
                    />
                  )}
                />
                <Controller
                  name="consentGranted"
                  control={control}
                  render={({ field }) => (
                    <CheckboxField
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      label="Confirm external ATS submission consent"
                      description="Resumes are validated externally only after explicit approval."
                    />
                  )}
                />
                {errors.consentGranted?.message && (
                  <p className="text-xs text-status-error">{errors.consentGranted.message}</p>
                )}
                <Button type="submit" className="w-full sm:w-auto">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Validate Form
                </Button>
              </form>
            </CardContent>
          </Card>
        </section>

        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>Responsive Chart Primitive (Recharts)</CardTitle>
              <CardDescription>
                Illustrative telemetry series verifying token colors.
              </CardDescription>
            </CardHeader>
            <CardContent className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={SAMPLE_SERIES}>
                  <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                  <XAxis dataKey="label" stroke="var(--text-muted)" fontSize={12} />
                  <YAxis stroke="var(--text-muted)" fontSize={12} />
                  <RechartsTooltip
                    contentStyle={{
                      backgroundColor: "var(--bg-elevated)",
                      borderColor: "var(--border-subtle)",
                      borderRadius: "8px",
                      color: "var(--text-primary)",
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="var(--accent-secondary)"
                    fill="var(--accent-soft)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card className="lg:col-span-6">
            <CardHeader>
              <CardTitle>State Primitives (Tabs, Loading, Empty, Error)</CardTitle>
              <CardDescription>Required workspace states across every MINI module.</CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="empty">
                <TabsList>
                  <TabsTrigger value="empty">Empty</TabsTrigger>
                  <TabsTrigger value="loading">Loading</TabsTrigger>
                  <TabsTrigger value="error">Error</TabsTrigger>
                </TabsList>
                <TabsContent value="empty">
                  <EmptyState
                    icon={FolderOpen}
                    title="No documents uploaded yet"
                    description="Upload a resume, certificate, or transcript to populate verified Career Memory."
                    actionLabel="Demo Action"
                    onAction={() => notify({ tone: "info", title: "Empty state CTA triggered" })}
                  />
                </TabsContent>
                <TabsContent value="loading">
                  <LoadingState rows={3} />
                </TabsContent>
                <TabsContent value="error">
                  <ErrorState
                    title={
                      simulateError ? "Retry succeeded state demo" : "Sample recoverable error"
                    }
                    message="Displays actionable recovery without exposing sensitive diagnostics."
                    code="err_sample"
                    onRetry={() => setSimulateError((prev) => !prev)}
                  />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </section>
      </main>
    </div>
  );
}
