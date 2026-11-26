"use client";

import { useQuery } from "@tanstack/react-query";
import { ErrorState } from "@/components/ui/error-state";
import { workspaceApi } from "@/lib/api/services/workspace";
import { AskAiPanel } from "./ask-ai-panel";
import { normalizeDashboard } from "./dashboard-data";
import { DashboardSkeleton } from "./dashboard-skeleton";
import { MetricCards } from "./metric-cards";
import { OverviewChart } from "./overview-chart";
import {
  FilesPanel, MeetingsPanel, ProjectsPanel, TasksPanel, TeamsPanel,
} from "./summary-panels";

export function DashboardView() {
  const query = useQuery({ queryKey: ["dashboard"], queryFn: workspaceApi.dashboard });

  if (query.isLoading) return <DashboardSkeleton />;

  if (query.isError) {
    return (
      <ErrorState
        title="Dashboard unavailable"
        message={query.error instanceof Error ? query.error.message : "Check your connection and try again."}
        onRetry={() => { void query.refetch(); }}
      />
    );
  }

  const model = normalizeDashboard(query.data);

  return (
    <div className="dashboard-page">
      <MetricCards metrics={model.metrics} />
      <div className="dashboard-grid dashboard-design-grid">
        <OverviewChart points={model.chart} />
        <ProjectsPanel projects={model.projects} />
        <FilesPanel files={model.files} />
        <TasksPanel tasks={model.tasks} />
        <TeamsPanel teams={model.teams} />
        <MeetingsPanel meetings={model.meetings} />
        <AskAiPanel />
      </div>
    </div>
  );
}
