import { redirectToLogin } from "@/lib/auth/client-redirect";
import type { ApiEnvelope, ApiRequestOptions } from "@/types/api";
import { isMockEnabled } from "./config";
import { parseEnvelope, unwrapEnvelope } from "./envelope";
import { ApiError } from "./errors";
import { getFixture } from "./mocks/fixtures/core";

const AUTH_ENDPOINTS: ReadonlySet<string> = new Set([
  "auth/login",
  "auth/session",
  "auth/logout",
  "auth/register",
  "auth/social/google/redirect",
  "auth/forgot-password",
  "auth/verify-reset-otp",
  "auth/reset-password",
]);

export function isAuthEndpoint(endpoint: string): boolean {
  const path = endpoint.replace(/[?#].*$/u, "");
  const trimmed = path.endsWith("/") ? path.slice(0, -1) : path;
  const normalized = trimmed
    .replace(/^\/api\/gateway\//u, "")
    .replace(/^\/gateway\//u, "")
    .replace(/^\/api\/v1\//u, "")
    .replace(/^\/api\//u, "")
    .replace(/^\//u, "");
  return AUTH_ENDPOINTS.has(normalized);
}

/** Normalize any caller path to the local gateway namespace. */
export function toGatewayPath(endpoint: string): string {
  if (endpoint.startsWith("/api/gateway/")) return endpoint;
  if (endpoint.startsWith("/gateway/")) return endpoint.replace(/^\/gateway\//u, "/api/gateway/");
  const stripped = endpoint.replace(/^\/api\/v1/u, "");
  return `/api/gateway${stripped.startsWith("/") ? "" : "/"}${stripped}`;
}

function buildInit(options: ApiRequestOptions): RequestInit {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(options.headers ?? {}),
  };

  const body =
    options.formData ??
    (options.body === undefined ? undefined : JSON.stringify(options.body));

  if (options.formData === undefined && options.body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  return {
    method: options.method ?? "GET",
    headers,
    credentials: "same-origin",
    ...(body === undefined ? {} : { body }),
    ...(options.signal === undefined ? {} : { signal: options.signal }),
  };
}

function handleUnauthorized(status: number, endpoint: string, error: ApiError): ApiError {
  if (status === 401 && !isAuthEndpoint(endpoint)) {
    redirectToLogin("session-expired");
  }
  return error;
}

/**
 * The single typed gateway for every client-side API call.
 * It never sees a token: the gateway route injects the Bearer credential.
 */
export async function request<T>(
  endpoint: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const path = toGatewayPath(endpoint);

  if (isMockEnabled(options.mockKey)) {
    const fixture = getFixture(options.mockKey ?? path) ?? getFixture("default");
    if (fixture === undefined) {
      throw new ApiError(0, "No fixture configured for mocked endpoint", [
        { field: "mockKey", message: options.mockKey ?? path },
      ]);
    }
    return unwrapEnvelope(parseEnvelope<T>(fixture));
  }

  let response: Response;
  try {
    response = await fetch(path, buildInit(options));
  } catch (cause) {
    if (cause instanceof ApiError) throw cause;
    throw new ApiError(0, "Network request failed", [], cause);
  }

  const payload: unknown = await response.json().catch((cause: unknown) => {
    throw handleUnauthorized(
      response.status,
      endpoint,
      new ApiError(response.status, "Invalid JSON response", [], cause),
    );
  });

  let envelope: ApiEnvelope<T>;
  try {
    envelope = parseEnvelope<T>(payload);
  } catch (cause) {
    const error =
      cause instanceof ApiError
        ? new ApiError(response.status, cause.message, cause.errors, cause)
        : new ApiError(response.status, "Malformed API response", [], cause);
    throw handleUnauthorized(response.status, endpoint, error);
  }

  if (!response.ok || !envelope.success) {
    throw handleUnauthorized(
      response.status,
      endpoint,
      ApiError.fromEnvelope(response.status, envelope),
    );
  }
  return envelope.data;
}
