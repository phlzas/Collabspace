import type { Notification } from "@/types/entities";
import { request } from "../client";

const mockKey = "notifications";

export const notificationsService = {
  list(): Promise<readonly Notification[]> {
    return request<readonly Notification[]>("/gateway/notifications", { mockKey });
  },

  markRead(id: string): Promise<Notification> {
    return request<Notification>(`/notifications/${id}/read`, {
      method: "PATCH",
      mockKey: "notifications-mark-read",
    });
  },

  markAllRead(): Promise<{ readonly updated: number }> {
    return request<{ readonly updated: number }>("/notifications/mark-all-read", {
      method: "POST",
      mockKey: "notifications-mark-all",
    });
  },
} as const;
