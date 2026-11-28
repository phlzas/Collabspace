import { buildLoginRedirect, redirectReasonFromSearch, safeRedirectTarget } from "./redirect";
import type { AuthRedirectReason } from "./redirect";
import { isProtectedPath, isPublicAuthPath, resolveRouteAccess } from "./roles";
import type { SessionVerification } from "./verify-session";

export { isPublicAuthPath };

export interface RouteAccessInput {
  readonly pathname: string;
  readonly search: string;
  readonly baseUrl: string;
  readonly session: SessionVerification;
}

export type RouteAccessDecision =
  | { readonly kind: "allow" }
  | { readonly kind: "redirect"; readonly url: string; readonly reason: AuthRedirectReason };

function assertNever(value: never): never {
  throw new Error(`Unhandled session status: ${String(value)}`);
}

/** Pure routing decision shared by server guards; performs no navigation. */
export function decideRouteAccess(input: RouteAccessInput): RouteAccessDecision {
  const { pathname, search, baseUrl, session } = input;

  if (isPublicAuthPath(pathname)) {
    // A recognized reason means the user was sent here by a guard: show the form.
    if (redirectReasonFromSearch(search) !== null) return { kind: "allow" };

    if (session.status === "valid") {
      const target =
        safeRedirectTarget(new URLSearchParams(search).get("redirectTo"), baseUrl, "/") ?? "/";
      return { kind: "redirect", url: target, reason: "auth-required" };
    }

    return { kind: "allow" };
  }

  if (!isProtectedPath(pathname)) return { kind: "allow" };

  if (session.status === "valid") {
    const access = resolveRouteAccess(pathname, session.session.role);
    if (access.allowed) return { kind: "allow" };

    // No redirectTo here: returning to the denied path would loop forever.
    return {
      kind: "redirect",
      url: buildLoginRedirect(baseUrl, "insufficient-role"),
      reason: "insufficient-role",
    };
  }

  let reason: AuthRedirectReason;
  switch (session.status) {
    case "anonymous":
      reason = "auth-required";
      break;
    case "invalid":
      reason = "session-expired";
      break;
    case "unavailable":
      reason = "session-unavailable";
      break;
    default:
      return assertNever(session);
  }

  return {
    kind: "redirect",
    url: buildLoginRedirect(baseUrl, reason, `${pathname}${search}`),
    reason,
  };
}
