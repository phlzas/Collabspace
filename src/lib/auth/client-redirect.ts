"use client";

import { buildLoginRedirect, type AuthRedirectReason } from "@/lib/auth/redirect";
import { isPublicAuthPath } from "@/lib/auth/roles";

export const AUTH_RESET_EVENT = "collabspace:auth-reset";

export const clientNavigation = {
  assign(url: string): void {
    window.location.assign(url);
  },
};

export function dispatchAuthReset(): void {
  window.dispatchEvent(new Event(AUTH_RESET_EVENT));
}

export interface LoginRedirectOptions {
  readonly redirectTo?: string | null;
  readonly navigate?: (url: string) => void;
  readonly reset?: boolean;
}

export function redirectToLogin(
  reason: AuthRedirectReason,
  options: LoginRedirectOptions = {},
): void {
  if (typeof window === "undefined" || isPublicAuthPath(window.location.pathname)) return;

  const redirectTo =
    options.redirectTo === undefined
      ? `${window.location.pathname}${window.location.search}`
      : options.redirectTo;
  const navigate = options.navigate ?? clientNavigation.assign;
  const reset = options.reset ?? true;

  if (reset) dispatchAuthReset();
  navigate(buildLoginRedirect(window.location.origin, reason, redirectTo));
}
