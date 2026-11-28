import { isPublicAuthPath } from "./roles";

export const AUTH_REASONS = [
  "auth-required",
  "session-expired",
  "session-unavailable",
  "insufficient-role",
] as const;

export type AuthRedirectReason = (typeof AUTH_REASONS)[number];

export function isAuthRedirectReason(value: unknown): value is AuthRedirectReason {
  return typeof value === "string" && AUTH_REASONS.some((reason) => reason === value);
}

export function redirectReasonFromSearch(search: string): AuthRedirectReason | null {
  const reason = new URLSearchParams(search).get("reason");
  return isAuthRedirectReason(reason) ? reason : null;
}

const CONTROL_CHARACTERS = /[\u0000-\u001f\u007f]/u;
const ENCODED_SEPARATOR = /%2f|%5c/iu;

/**
 * Resolves an untrusted redirect target to a same-origin path plus query.
 * Returns `fallback` for every rejected value; never returns an absolute URL.
 */
export function safeRedirectTarget(
  value: string | null | undefined,
  baseUrl: string,
  fallback: string | null = "/",
): string | null {
  if (value === null || value === undefined || value.length === 0) return fallback;
  if (CONTROL_CHARACTERS.test(value)) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;
  if (value.includes("\\")) return fallback;

  const firstSegment = value.slice(1).split(/[/?#]/u)[0] ?? "";
  if (ENCODED_SEPARATOR.test(firstSegment)) return fallback;

  let base: URL;
  let target: URL;
  try {
    base = new URL(baseUrl);
    target = new URL(value, baseUrl);
  } catch {
    return fallback;
  }

  if (target.origin !== base.origin) return fallback;

  const { pathname, search } = target;
  if (isPublicAuthPath(pathname)) return fallback;
  if (pathname.startsWith("/api/") || pathname.startsWith("/_next/")) return fallback;
  if (pathname.includes(".")) return fallback;

  return `${pathname}${search}`;
}

/** Builds an absolute login URL carrying the reason and any safe return target. */
export function buildLoginRedirect(
  baseUrl: string,
  reason: AuthRedirectReason,
  redirectTo?: string | null,
): string {
  const url = new URL("/login", baseUrl);
  url.searchParams.set("reason", reason);

  const target = safeRedirectTarget(redirectTo, baseUrl, null);
  if (target !== null) url.searchParams.set("redirectTo", target);

  return url.toString();
}
