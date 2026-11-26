import { request } from "../client";

export const chatService = {
  listMessages(projectId: string): Promise<unknown> {
    return request<unknown>(`/projects/${projectId}/messages`, {
      mockKey: "messages",
    });
  },

  sendMessage(projectId: string, body: unknown): Promise<unknown> {
    return request<unknown>(`/projects/${projectId}/messages`, {
      method: "POST",
      body,
      mockKey: "messages",
    });
  },

  markRead(projectId: string): Promise<unknown> {
    return request<unknown>(`/projects/${projectId}/messages/mark-read`, {
      method: "POST",
      mockKey: "messages",
    });
  },

  editMessage(id: string, body: unknown): Promise<unknown> {
    return request<unknown>(`/messages/${id}`, {
      method: "PATCH",
      body,
      mockKey: "messages",
    });
  },
} as const;
