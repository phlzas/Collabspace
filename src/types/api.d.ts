/**
 * Wire-level API contracts. The upstream responds with a standard envelope:
 * { success, message, data, errors? }
 */

export interface ApiFieldError {
  readonly field: string;
  readonly message: string;
}

export interface ApiEnvelope<T> {
  readonly success: boolean;
  readonly message: string;
  readonly data: T;
  readonly errors?: readonly ApiFieldError[];
}

export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export interface ApiRequestOptions {
  readonly method?: HttpMethod;
  readonly body?: unknown;
  readonly formData?: FormData;
  readonly headers?: Readonly<Record<string, string>>;
  readonly signal?: AbortSignal;
  /** Enables fixture mocking for this endpoint when NEXT_PUBLIC_USE_MOCKS is on. */
  readonly mockKey?: string;
}

export interface PaginatedData<T> {
  readonly items: readonly T[];
  readonly total: number;
  readonly page: number;
  readonly perPage: number;
}

export interface LoginCredentials {
  readonly email: string;
  readonly password: string;
  readonly remember?: boolean;
}

export interface LoginResult {
  readonly token: string;
  readonly user: User;
}

export interface SessionPayload {
  readonly authenticated: boolean;
  readonly user: User | null;
  readonly role: Role | null;
}
import type { Role, User } from "./entities";
