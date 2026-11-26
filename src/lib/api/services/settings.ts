import { request } from "../client";

export const settingsService = {
  get(section: string): Promise<unknown> {
    return request<unknown>(`/settings/${section}`, { mockKey: "settings" });
  },

  update(section: string, body: unknown): Promise<unknown> {
    return request<unknown>(`/settings/${section}`, {
      method: "PUT",
      body,
      mockKey: "settings",
    });
  },
} as const;
