"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { Activity, FolderKanban, ListTodo, Sparkles, Users } from "lucide-react";
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from "recharts";
import { toast } from "sonner";
import { PageHeading } from "@/components/common/page-heading";
import { ErrorState } from "@/components/ui/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { workspaceApi } from "@/lib/api/services/workspace";

type Row = Record<string, unknown>;
type ReportKey = "projects" | "tasks" | "teams" | "users";

function record(value: unknown): Row {
  return value !== null && typeof value === "object" && !Array.isArray(value) ? value as Row : {};
}

function list(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter((item): item is Row => item !== null && typeof item === "object") : [];
}

function number(value: unknown): number | null {
  const parsed = Number(value);
  return value === null || value === undefined || value === "" || !Number.isFinite(parsed) ? null : parsed;
}

function percent(value: number | null): string {
  return value === null ? "—" : `${Math.round(value)}%`;
}

function chartRows(source: unknown, valueKeys: readonly string[]): Row[] {
  const chart = record(record(source).chart);
  return list(chart.data).map((row) => ({
    label: String(row.label ?? row.month ?? ""),
    value: valueKeys.map((key) => number(row[key])).find((item) => item !== null) ?? 0,
    projects: number(row.projects) ?? 0,
    completed_tasks: number(row.completed_tasks) ?? 0,
    created_tasks: number(row.created_tasks) ?? 0,
  }));
}

export function ReportsView() {
  const [reportType, setReportType] = useState<ReportKey>("projects");
  const [note, setNote] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [generated, setGenerated] = useState(false);

  const projectsQuery = useQuery({ queryKey: ["reports", "projects"], queryFn: () => workspaceApi.reports("projects"), staleTime: 60_000 });
  const tasksQuery = useQuery({ queryKey: ["reports", "tasks"], queryFn: () => workspaceApi.reports("tasks"), staleTime: 60_000 });
  const teamsQuery = useQuery({ queryKey: ["reports", "teams"], queryFn: () => workspaceApi.reports("teams"), staleTime: 60_000 });
  const usersQuery = useQuery({ queryKey: ["reports", "users"], queryFn: () => workspaceApi.reports("users"), staleTime: 60_000 });

  const projectData = record(projectsQuery.data);
  const taskData = record(tasksQuery.data);
  const teamData = record(teamsQuery.data);
  const userData = record(usersQuery.data);
  const projectSummary = record(projectData.summary);
  const taskSummary = record(taskData.summary);
  const teamSummary = record(teamData.summary);
  const teams = list(teamData.teams);
  const teamActivity = teams.length
    ? teams.reduce((sum, team) => sum + (number(team.completion_rate) ?? 0), 0) / teams.length
    : null;
  const projectSeries = useMemo(() => chartRows(projectData, ["projects", "completed_tasks"]), [projectData]);
  const taskSeries = useMemo(() => chartRows(taskData, ["completed_tasks"]), [taskData]);
  const userSeries = useMemo(() => chartRows(userData, ["completed_tasks", "created_tasks"]), [userData]);
  const loading = projectsQuery.isLoading || tasksQuery.isLoading || teamsQuery.isLoading || usersQuery.isLoading;
  const failed = [projectsQuery, tasksQuery, teamsQuery].find((query) => query.isError);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (startDate && endDate && startDate > endDate) {
      toast.error("Start date must be before end date.");
      return;
    }
    setGenerated(true);
    toast.success("Detailed report prepared from current workspace data.");
  }

  return (
    <>
      <PageHeading eyebrow="INSIGHTS" title="Reports" description="Understand progress, workload, and team performance." />
      {failed ? <ErrorState title="Reports unavailable" message={failed.error instanceof Error ? failed.error.message : "One or more reports could not be loaded."} onRetry={() => { void Promise.all([projectsQuery.refetch(), tasksQuery.refetch(), teamsQuery.refetch(), usersQuery.refetch()]); }} /> : null}
      <div className="reports-metrics">
        <Metric title="Task Completion Rate" value={percent(number(taskSummary.completion_rate))} foot={`${number(taskSummary.on_time_completion_rate) ?? 0}% completed on time`} icon={<ListTodo size={16} />} tone="blue" loading={loading} />
        <Metric title="Projects Completion Rate" value={percent(number(projectSummary.average_completion_rate))} foot={`${number(projectSummary.completed_projects) ?? 0} projects completed`} icon={<FolderKanban size={16} />} tone="green" loading={loading} />
        <Metric title="Teams Activity Rate" value={percent(teamActivity)} foot={`${number(teamSummary.total_assigned_tasks) ?? 0} assigned tasks`} icon={<Users size={16} />} tone="violet" loading={loading} />
      </div>
      <div className="reports-grid">
        <ChartPanel title="Task Completion by Month" icon={<ListTodo size={15} />} loading={loading} rows={taskSeries} kind="bar" color="#1261f5" />
        <ChartPanel title="Projects Progress" icon={<FolderKanban size={15} />} loading={loading} rows={projectSeries} kind="area" color="#9be9a5" />
        <ChartPanel title="Worker Activity Rate" icon={<Activity size={15} />} loading={loading} rows={userSeries} kind="line" color="#1261f5" />
        <section className="panel report-builder">
          <div className="report-builder-title"><h2>Submit a detailed report</h2><Sparkles size={16} aria-hidden="true" /></div>
          <form onSubmit={submit}>
            <label className="sr-only" htmlFor="report-type">Report type</label>
            <select id="report-type" value={reportType} onChange={(event) => setReportType(event.target.value as ReportKey)}>
              <option value="projects">Projects report</option><option value="tasks">Tasks report</option><option value="teams">Teams report</option><option value="users">Worker activity report</option>
            </select>
            <label className="sr-only" htmlFor="report-note">Report note</label>
            <input id="report-note" value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add note" />
            <div className="report-date-range"><label><span className="sr-only">Start date</span><input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} /></label><label><span className="sr-only">End date</span><input type="date" value={endDate} onChange={(event) => setEndDate(event.target.value)} /></label></div>
            <div className="report-builder-footer">{generated ? <span role="status">Report view prepared</span> : <span>Uses the latest live report data</span>}<button className="button-primary" type="submit" disabled={loading}>Submit</button></div>
          </form>
        </section>
      </div>
      {!loading && !failed ? <section className="report-totals" aria-label="Report totals"><span><b>{number(taskSummary.total_tasks) ?? 0}</b> tasks</span><span><b>{number(projectSummary.total_projects) ?? 0}</b> projects</span><span><b>{number(teamSummary.total_teams) ?? teams.length}</b> teams</span><span><b>{number(taskSummary.overdue_tasks) ?? 0}</b> overdue tasks</span></section> : null}
    </>
  );
}

function Metric({ title, value, foot, icon, tone, loading }: { title: string; value: string; foot: string; icon: React.ReactNode; tone: string; loading: boolean }) {
  return <article className={`report-metric report-metric-${tone}`}><div className="report-metric-top"><span>{title}</span><i>{icon}</i></div>{loading ? <Skeleton className="report-metric-skeleton" /> : <strong>{value}</strong>}<small>{foot}</small></article>;
}

function ChartPanel({ title, icon, rows, kind, color, loading }: { title: string; icon: React.ReactNode; rows: Row[]; kind: "bar" | "area" | "line"; color: string; loading: boolean }) {
  return <section className="panel report-chart"><header><h2>{title}</h2>{icon}</header>{loading ? <div className="report-chart-skeleton"><Skeleton className="h-3 w-full" /><Skeleton className="h-32 w-full" /></div> : rows.length ? <div className="report-chart-body"><ResponsiveContainer width="100%" height="100%">{kind === "bar" ? <BarChart data={rows} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 9, fill: "#929baa" }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 8, fill: "#929baa" }} axisLine={false} tickLine={false} /><Tooltip /><Bar dataKey="completed_tasks" fill={color} radius={[3, 3, 0, 0]} /></BarChart> : kind === "area" ? <AreaChart data={rows} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 9, fill: "#929baa" }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 8, fill: "#929baa" }} axisLine={false} tickLine={false} /><Tooltip /><Area type="monotone" dataKey="projects" stroke="#71d981" fill={color} fillOpacity={0.55} /></AreaChart> : <LineChart data={rows} margin={{ top: 12, right: 8, left: -18, bottom: 0 }}><CartesianGrid stroke="#edf0f5" vertical={false} /><XAxis dataKey="label" tick={{ fontSize: 9, fill: "#929baa" }} axisLine={false} tickLine={false} /><YAxis tick={{ fontSize: 8, fill: "#929baa" }} axisLine={false} tickLine={false} /><Tooltip /><Line type="monotone" dataKey="completed_tasks" stroke={color} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} /></LineChart>}</ResponsiveContainer></div> : <div className="report-chart-empty">No report history is available for this view yet.</div>}</section>;
}
