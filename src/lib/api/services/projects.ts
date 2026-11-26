import { request } from "../client";

export const projectsService = {
  list(query?: string): Promise<unknown> {
    return request<unknown>(`/projects${query ? `?${query}` : ""}`, {
      mockKey: "projects",
    });
  },

  create(body: unknown): Promise<unknown> {
    return request<unknown>("/projects", {
      method: "POST",
      body,
      mockKey: "projects",
    });
  },

  get(id: string): Promise<unknown> {
    return request<unknown>(`/projects/${id}`, { mockKey: "projects" });
  },

  update(id: string, body: unknown): Promise<unknown> {
    return request<unknown>(`/projects/${id}`, {
      method: "PUT",
      body,
      mockKey: "projects",
    });
  },

  remove(id: string): Promise<unknown> {
    return request<unknown>(`/projects/${id}`, {
      method: "DELETE",
      mockKey: "projects",
    });
  },
} as const;
