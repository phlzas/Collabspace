/** Public runtime configuration. No secrets belong in this module. */

export const API_BASE_URL =
  process.env["NEXT_PUBLIC_API_BASE_URL"] ?? "https://collabspace.huma-volve.com";

export const API_PREFIX = "/api/v1";

export const USE_MOCKS = process.env["NEXT_PUBLIC_USE_MOCKS"] === "true";

const rawMockEndpoints =
  process.env["NEXT_PUBLIC_MOCK_ENDPOINTS"] ?? process.env["MOCK_ENDPOINTS"] ?? "";

export const MOCK_ENDPOINTS: readonly string[] = rawMockEndpoints
  .split(",")
  .map((entry) => entry.trim())
  .filter((entry) => entry.length > 0);

export const TOKEN_COOKIE = "collabspace_token";
export const ROLE_COOKIE = "collabspace_role";

export function upstreamUrl(path: string): string {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const versioned = normalized.startsWith(API_PREFIX)
    ? normalized
    : `${API_PREFIX}${normalized}`;
  return `${API_BASE_URL.replace(/\/$/u, "")}${versioned}`;
}

export function isMockEnabled(mockKey?: string): boolean {
  if (!USE_MOCKS) return false;
  if (mockKey === undefined) return false;
  return MOCK_ENDPOINTS.includes(mockKey) || MOCK_ENDPOINTS.includes("*");
}
