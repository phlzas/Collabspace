import { request } from "../client";

export const profileService = {
  me: () => request<unknown>("/auth/me"),
  tasks: () => request<unknown>("/auth/profile/tasks"),
  files: () => request<unknown>("/auth/profile/files"),
  update: (formData: FormData) => request<unknown>("/auth/profile", { method: "POST", formData }),
} as const;
