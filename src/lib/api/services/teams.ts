import { request } from "../client";

export const teamsService = {
  list(query?: string): Promise<unknown> {
    return request<unknown>(`/teams${query ? `?${query}` : ""}`, {
      mockKey: "teams",
    });
  },

  create(body: unknown): Promise<unknown> {
    return request<unknown>("/teams", {
      method: "POST",
      body,
      mockKey: "teams",
    });
  },

  projectTeams(projectId: string): Promise<unknown> {
    return request<unknown>(`/projects/${projectId}/teams`, {
      mockKey: "teams",
    });
  },

  get(id: string): Promise<unknown> {
    return request<unknown>(`/teams/${encodeURIComponent(id)}`, { mockKey: "teams" });
  },

  assign(projectId: string, teamId: string): Promise<unknown> {
    return request<unknown>(`/projects/${projectId}/teams`, {
      method: "POST",
      body: { team_ids: [teamId] },
      mockKey: "teams",
    });
  },

  remove(projectId: string, teamId: string): Promise<unknown> {
    return request<unknown>(`/projects/${projectId}/teams/${teamId}`, {
      method: "DELETE",
      mockKey: "teams",
    });
  },
} as const;
