import type { LucideIcon } from "lucide-react";
import { CheckCircle2, CircleDashed, FolderKanban, ListTodo } from "lucide-react";
import { pretty, records } from "@/lib/api/services/workspace";

export type Row = Record<string, unknown>;

export interface MetricCardData {
  readonly title: string;
  readonly amount: unknown;
  readonly foot: unknown;
  readonly icon: LucideIcon;
  readonly tone: "amber" | "blue" | "green" | "violet";
}

export interface ChartPoint {
  readonly month: string;
  readonly progress: number;
}

export interface DashboardModel {
  readonly metrics: readonly MetricCardData[];
  readonly projects: readonly Row[];
  readonly files: readonly Row[];
  readonly tasks: readonly Row[];
  readonly teams: readonly Row[];
  readonly meetings: readonly Row[];
  readonly chart: readonly ChartPoint[];
}

export function asRow(input: unknown): Row | undefined {
  if (input === null || typeof input !== "object" || Array.isArray(input)) return undefined;
  return input as Row;
}

export function value(row: Row, ...keys: string[]): unknown {
  for (const key of keys) {
    const candidate = row[key];
    if (candidate !== undefined && candidate !== null && candidate !== "") return candidate;
  }
  return undefined;
}

export function label(row: Row, ...keys: string[]): string {
  return pretty(value(row, ...keys));
}

export function personName(input: unknown): string {
  const row = asRow(input);
  return row === undefined ? pretty(input) : label(row, "name", "full_name", "email");
}

export function percent(input: unknown): number {
  const parsed = Number(input);
  return Number.isFinite(parsed) ? Math.max(0, Math.min(100, parsed)) : 0;
}

export function initials(input: unknown): string {
  const words = String(input ?? "?").trim().split(/\s+/u).filter(Boolean);
  const first = words[0] ?? "";
  const last = words.length > 1 ? words[words.length - 1] ?? "" : "";
  const result = `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
  return result === "" ? "?" : result;
}

/** Maps the dashboard API payload into view data. Missing fields stay empty — never fabricated. */
export function normalizeDashboard(data: unknown): DashboardModel {
  const root = asRow(data) ?? {};
  const overview = asRow(value(root, "overview")) ?? {};
  const taskSummary = asRow(value(overview, "tasks")) ?? {};
  const stats = asRow(value(root, "stats")) ?? asRow(value(root, "statistics")) ?? root;

  const metrics: readonly MetricCardData[] = [
    {
      title: "Pending Tasks",
      amount: value(stats, "pending_tasks", "pending") ?? value(taskSummary, "pending"),
      foot: value(stats, "pending_change", "pending_tasks_change"),
      icon: ListTodo,
      tone: "amber",
    },
    {
      title: "In Progress",
      amount: value(stats, "in_progress_tasks", "in_progress") ?? value(taskSummary, "in_progress"),
      foot: value(stats, "in_progress_change", "in_progress_tasks_change"),
      icon: CircleDashed,
      tone: "blue",
    },
    {
      title: "Completed",
      amount: value(stats, "completed_tasks", "completed") ?? value(taskSummary, "completed"),
      foot: value(stats, "completed_change", "completed_tasks_change"),
      icon: CheckCircle2,
      tone: "green",
    },
    {
      title: "Completion Rate",
      amount: value(stats, "completion_rate") ?? value(taskSummary, "completion_rate"),
      foot: value(stats, "completion_rate_change"),
      icon: FolderKanban,
      tone: "violet",
    },
  ];

  const chart: readonly ChartPoint[] = records(
    value(root, "yearly_timeline", "project_overview", "timeline"),
  ).map((row) => ({
    month: String(value(row, "label", "month", "name") ?? "—"),
    progress: percent(value(row, "progress", "completion_rate", "completed_tasks", "projects")),
  }));

  return {
    metrics,
    chart,
    projects: records(value(root, "projects", "active_projects")),
    tasks: records(value(root, "tasks", "recent_tasks", "upcoming_tasks")),
    files: records(value(root, "files", "recent_files")),
    meetings: records(value(root, "meetings", "upcoming_meetings")),
    teams: records(value(root, "teams", "team_status", "team_members")),
  };
}
