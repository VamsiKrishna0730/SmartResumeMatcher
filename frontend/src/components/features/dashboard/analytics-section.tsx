"use client";

import * as React from "react";
import { BarChart3 } from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";

import { EmptyState } from "@/components/feedback/empty-state";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { DashboardAnalytics } from "@/lib/dashboard/types";

interface AnalyticsSectionProps {
  analytics: DashboardAnalytics;
}

const TOOLTIP_STYLE = {
  backgroundColor: "var(--bg-elevated)",
  borderColor: "var(--border-subtle)",
  borderRadius: "8px",
  color: "var(--text-primary)",
  fontSize: "12px",
};

export function AnalyticsSection({ analytics }: AnalyticsSectionProps) {
  const [dateRange, setDateRange] = React.useState<"7d" | "30d" | "90d">("30d");

  const activityData = analytics.activityByRange[dateRange];
  const hasAnyData =
    activityData.length > 0 ||
    analytics.pipeline.length > 0 ||
    analytics.sources.length > 0 ||
    analytics.skillCoverage.length > 0;

  return (
    <Card className="min-w-0 overflow-hidden p-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="font-display text-lg font-semibold text-foreground">Career Analytics</h3>
            <Badge variant="neutral" className="font-mono text-[10px]">
              Illustrative
            </Badge>
          </div>
          <p className="text-xs text-foreground-secondary">
            Opportunity flow, application stages, job sources, and skill coverage.
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-md border border-border bg-secondary p-0.5">
          {(["7d", "30d", "90d"] as const).map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => setDateRange(range)}
              className={`rounded px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                dateRange === range
                  ? "bg-card text-foreground shadow-card"
                  : "text-foreground-muted hover:text-foreground"
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {!hasAnyData ? (
        <div className="pt-5">
          <EmptyState
            icon={BarChart3}
            title="No analytics data yet"
            description="Opportunity matching trends and application progress charts populate as you discover jobs and track applications."
          />
        </div>
      ) : (
        <Tabs defaultValue="activity" className="mt-4">
          <TabsList className="flex h-auto flex-wrap justify-start">
            <TabsTrigger value="activity">Opportunity Activity</TabsTrigger>
            <TabsTrigger value="pipeline">Application Pipeline</TabsTrigger>
            <TabsTrigger value="sources">Job Sources</TabsTrigger>
            <TabsTrigger value="skills">Skill Coverage</TabsTrigger>
          </TabsList>

          <TabsContent value="activity" className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={activityData}>
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                <XAxis dataKey="period" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Area
                  type="monotone"
                  dataKey="matched"
                  name="Matched"
                  stroke="var(--accent-secondary)"
                  fill="var(--accent-soft)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="saved"
                  name="Saved"
                  stroke="var(--accent-cyan)"
                  fill="transparent"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="accepted"
                  name="Accepted"
                  stroke="var(--status-success)"
                  fill="transparent"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </TabsContent>

          <TabsContent value="pipeline" className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.pipeline}>
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                <XAxis
                  dataKey="stage"
                  stroke="var(--text-muted)"
                  fontSize={10}
                  interval={0}
                  angle={-15}
                  textAnchor="end"
                  height={48}
                />
                <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Applications"
                  fill="var(--accent-secondary)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </TabsContent>

          <TabsContent value="sources" className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.sources} layout="vertical">
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                <XAxis
                  type="number"
                  stroke="var(--text-muted)"
                  fontSize={12}
                  allowDecimals={false}
                />
                <YAxis
                  type="category"
                  dataKey="source"
                  stroke="var(--text-muted)"
                  fontSize={12}
                  width={80}
                />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Bar
                  dataKey="count"
                  name="Matched Roles"
                  fill="var(--accent-cyan)"
                  radius={[0, 6, 6, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </TabsContent>

          <TabsContent value="skills" className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.skillCoverage}>
                <CartesianGrid stroke="var(--border-subtle)" strokeDasharray="3 3" />
                <XAxis dataKey="category" stroke="var(--text-muted)" fontSize={12} />
                <YAxis stroke="var(--text-muted)" fontSize={12} allowDecimals={false} />
                <RechartsTooltip contentStyle={TOOLTIP_STYLE} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="matching"
                  name="Matching Skills"
                  fill="var(--status-success)"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="missing"
                  name="Missing Skills"
                  fill="var(--status-warning)"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </TabsContent>
        </Tabs>
      )}
    </Card>
  );
}
