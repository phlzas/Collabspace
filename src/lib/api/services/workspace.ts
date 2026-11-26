import { request } from "@/lib/api/client";

export const workspaceApi = {
  dashboard: () => request<unknown>("/dashboard", { mockKey: "dashboard" }),
  projects: (query = "") => request<unknown>(`/projects${query ? `?${query}` : ""}`, { mockKey: "projects" }),
  project: (id: string) => request<unknown>(`/projects/${id}/overview`),
  tasks: (query = "") => request<unknown>(`/tasks${query ? `?${query}` : ""}`, { mockKey: "tasks" }),
  kanban: (id: string) => request<unknown>(`/projects/${id}/tasks/kanban`),
  files: (query = "") => request<unknown>(`/files${query ? `?${query}` : ""}`, { mockKey: "files" }),
  teams: (query = "") => request<unknown>(`/teams${query ? `?${query}` : ""}`, { mockKey: "teams" }),
  meetings: (query = "") => request<unknown>(`/meetings${query ? `?${query}` : ""}`, { mockKey: "meetings" }),
  messages: (projectId: string) => request<unknown>(`/projects/${projectId}/messages?per_page=50`, { mockKey: "messages" }),
  reports: (type: "projects" | "tasks" | "teams" | "users") => request<unknown>(`/reports/${type}`),
  ask: (query: string) => request<unknown>("/ai/ask", { method: "POST", body: { query } }),
};

export function records(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.filter((item): item is Record<string, unknown> => !!item && typeof item === "object");
  if (!value || typeof value !== "object") return [];
  const row = value as Record<string, unknown>;
  for (const key of ["data", "items", "results", "projects", "tasks", "files", "teams", "meetings", "users", "messages", "notifications"]) {
    const found = row[key];
    if (Array.isArray(found)) return records(found);
    if (found && typeof found === "object") { const nested = records(found); if (nested.length) return nested; }
  }
  return [];
}

export function pretty(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (typeof value === "object") return Array.isArray(value) ? `${value.length} items` : "Details";
  return String(value).replaceAll("_", " ");
}
