import { request } from "../client";

export const meetingsService = {
  list(query?: string): Promise<unknown> {
    return request<unknown>(`/meetings${query ? `?${query}` : ""}`, {
      mockKey: "meetings",
    });
  },

  create(payload: {
    title: string;
    starts_at: string;
    participants: string[];
  }): Promise<unknown> {
    return request<unknown>("/meetings", {
      method: "POST",
      body: payload,
      mockKey: "meetings",
    });
  },

  markAttendance(
    id: string,
    attendance: Array<{ user_id: string; attended: boolean }>,
  ): Promise<unknown> {
    return request<unknown>(`/meetings/${id}/attendance`, {
      method: "PATCH",
      body: { attendance },
      mockKey: "meetings",
    });
  },

  generateSummary(id: string, transcript: string): Promise<unknown> {
    return request<unknown>(`/meetings/${id}/summary/generate`, {
      method: "POST",
      body: { transcript },
      mockKey: "meetings",
    });
  },
} as const;
