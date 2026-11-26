import { request } from "../client";

export const tasksService = {
  list(query?: string): Promise<unknown> {
    return request<unknown>(`/tasks${query ? `?${query}` : ""}`, {
      mockKey: "tasks",
    });
  },

  kanban(projectId: string): Promise<unknown> {
    return request<unknown>(`/projects/${projectId}/tasks/kanban`, {
      mockKey: "tasks",
    });
  },

  updateStatus(id: string, status: string): Promise<unknown> {
    return request<unknown>(`/tasks/${id}/status`, {
      method: "PATCH",
      body: { status },
      mockKey: "tasks",
    });
  },

  create(body: unknown): Promise<unknown> {
    return request<unknown>("/tasks", {
      method: "POST",
      body,
      mockKey: "tasks",
    });
  },

  get(id: string): Promise<unknown> {
    return request<unknown>(`/tasks/${id}`, { mockKey: "tasks" });
  },
} as const;
