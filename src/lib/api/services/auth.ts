import type { LoginCredentials, SessionPayload } from "@/types/api";
import type { User } from "@/types/entities";
import { request } from "../client";
import { parseEnvelope } from "../envelope";
import { ApiError } from "../errors";

async function authFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(path, {
      ...init,
      credentials: "same-origin",
      headers: { Accept: "application/json", ...(init.headers ?? {}) },
    });
  } catch (cause) {
    if (cause instanceof ApiError) throw cause;
    throw new ApiError(0, "Network request failed", [], cause);
  }

  const payload: unknown = await response.json().catch((cause: unknown) => {
    throw new ApiError(response.status, "Invalid JSON response", [], cause);
  });
  const envelope = parseEnvelope<T>(payload);
  if (!response.ok || !envelope.success) {
    throw ApiError.fromEnvelope(response.status, envelope);
  }
  return envelope.data;
}

export const authService = {
  login(credentials: LoginCredentials): Promise<User> {
    return authFetch<User>("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(credentials),
    });
  },

  async logout(): Promise<void> {
    await authFetch<null>("/api/auth/logout", { method: "POST" });
  },

  session(): Promise<SessionPayload> {
    return authFetch<SessionPayload>("/api/auth/session", { method: "GET" });
  },

  changePassword(payload: {
    current_password: string;
    password: string;
    password_confirmation: string;
  }): Promise<unknown> {
    return request<unknown>("/auth/password", {
      method: "PUT",
      body: payload,
      mockKey: "auth",
    });
  },
} as const;
