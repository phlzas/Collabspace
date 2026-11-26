import { request } from "../client";

export const filesService = {
  list(query?: string): Promise<unknown> {
    return request<unknown>(`/files${query ? `?${query}` : ""}`, {
      mockKey: "files",
    });
  },

  upload(formData: FormData): Promise<unknown> {
    return request<unknown>("/files", {
      method: "POST",
      formData,
      mockKey: "files",
    });
  },

  remove(id: string): Promise<unknown> {
    return request<unknown>(`/files/${id}`, {
      method: "DELETE",
      mockKey: "files",
    });
  },

  downloadUrl(id: string): Promise<unknown> {
    return request<unknown>(`/files/${id}/download`, { mockKey: "files" });
  },

  detail(id: string): Promise<unknown> {
    return request<unknown>(`/files/${id}`, { mockKey: "files" });
  },
} as const;
