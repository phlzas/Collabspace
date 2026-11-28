import { describe, expect, it } from "vitest";
import type { AuthRedirectReason } from "@/lib/auth/redirect";
import { decideRouteAccess } from "@/lib/auth/route-access";
import type { Role } from "@/types/entities";

const BASE_URL = "http://localhost:3000";

interface ExpectedDecision {
  readonly kind: "allow" | "redirect";
  readonly reason: AuthRedirectReason | null;
  readonly urlPath: string | null;
  readonly redirectTo: string | null;
}

const ALLOW: ExpectedDecision = { kind: "allow", reason: null, urlPath: null, redirectTo: null };

function redirect(
  reason: AuthRedirectReason,
  urlPath: string,
  redirectTo: string | null,
): ExpectedDecision {
  return { kind: "redirect", reason, urlPath, redirectTo };
}

function valid(role: Role) {
  const user = { id: "1", name: "A", email: "a@b.c", role };
  return { status: "valid" as const, session: { authenticated: true, user, role } };
}

const SESSIONS = [
  { name: "anonymous", value: { status: "anonymous" } },
  { name: "invalid", value: { status: "invalid" } },
  { name: "unavailable", value: { status: "unavailable" } },
  { name: "valid Team Member", value: valid("Team Member") },
  { name: "valid Project Manager", value: valid("Project Manager") },
  { name: "valid Administrator", value: valid("Administrator") },
] as const;

interface RouteCase {
  readonly pathname: string;
  readonly search: string;
}

const ROUTES: readonly RouteCase[] = [
  { pathname: "/", search: "" },
  { pathname: "/teams", search: "" },
  { pathname: "/reports", search: "" },
  { pathname: "/settings/users", search: "" },
  { pathname: "/settings/audit", search: "" },
  { pathname: "/settings/profile", search: "" },
  { pathname: "/forgot-password", search: "" },
  { pathname: "/login", search: "?reason=insufficient-role" },
];

/** Expectations are written independently of the production gate resolver. */
const ROLE_GATES: Readonly<Record<string, readonly Role[]>> = {
  "/reports": ["Administrator", "Project Manager"],
  "/settings/users": ["Administrator"],
  "/settings/audit": ["Administrator", "Project Manager"],
};

interface SessionShape {
  readonly status: string;
  readonly session?: { readonly role: Role };
}

function expected(route: RouteCase, session: SessionShape): ExpectedDecision {
  if (route.pathname === "/login" && route.search === "?reason=insufficient-role") {
    return ALLOW;
  }
  if (route.pathname === "/forgot-password") {
    return session.status === "valid" ? redirect("auth-required", "/", null) : ALLOW;
  }

  if (session.status === "valid") {
    const allowedRoles = ROLE_GATES[route.pathname] ?? [];
    const role = session.session?.role;
    if (allowedRoles.length === 0 || (role !== undefined && allowedRoles.includes(role))) {
      return ALLOW;
    }
    return redirect("insufficient-role", "/login", null);
  }

  const reason: AuthRedirectReason =
    session.status === "anonymous"
      ? "auth-required"
      : session.status === "invalid"
        ? "session-expired"
        : "session-unavailable";
  return redirect(reason, "/login", `${route.pathname}${route.search}`);
}

describe("decideRouteAccess", () => {
  for (const route of ROUTES) {
    for (const entry of SESSIONS) {
      const label = `${entry.name} on ${route.pathname}${route.search}`;

      it(`${label} resolves to ${expected(route, entry.value).reason ?? "allow"}`, () => {
        const decision = decideRouteAccess({
          pathname: route.pathname,
          search: route.search,
          baseUrl: BASE_URL,
          session: entry.value,
        });
        const expectation = expected(route, entry.value);

        expect(decision.kind).toBe(expectation.kind);
        if (decision.kind === "redirect") {
          expect(decision.reason).toBe(expectation.reason);
          const url = new URL(decision.url, BASE_URL);
          expect(url.pathname).toBe(expectation.urlPath);
          expect(url.searchParams.get("redirectTo")).toBe(expectation.redirectTo);
        }
      });
    }
  }

  it("never preserves redirectTo for an insufficient-role denial", () => {
    const gatedPaths: readonly string[] = [
      "/reports",
      "/settings/users",
      "/settings/audit",
    ];

    for (const pathname of gatedPaths) {
      const decision = decideRouteAccess({
        pathname,
        search: "",
        baseUrl: BASE_URL,
        session: valid("Team Member"),
      });

      expect(decision.kind).toBe("redirect");
      if (decision.kind === "redirect") {
        expect(decision.reason).toBe("insufficient-role");
        expect(new URL(decision.url, BASE_URL).searchParams.has("redirectTo")).toBe(false);
      }
    }
  });
});
