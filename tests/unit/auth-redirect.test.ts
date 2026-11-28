import { describe, expect, it } from "vitest";
import {
  buildLoginRedirect,
  redirectReasonFromSearch,
  safeRedirectTarget,
  type AuthRedirectReason,
} from "@/lib/auth/redirect";

const BASE_URL = "http://localhost:3000";
const SAFE_FALLBACK = "/";
const KNOWN_REASONS: readonly AuthRedirectReason[] = [
  "auth-required",
  "session-expired",
  "session-unavailable",
  "insufficient-role",
];

function parseTarget(target: string): URL {
  return new URL(target, BASE_URL);
}

describe("safeRedirectTarget", () => {
  it("accepts a same-origin path with a query string", () => {
    expect(safeRedirectTarget("/reports?tab=week", BASE_URL)).toBe("/reports?tab=week");
  });

  it("accepts a plain same-origin path", () => {
    expect(safeRedirectTarget("/projects/prj-001/tasks", BASE_URL)).toBe(
      "/projects/prj-001/tasks",
    );
  });

  it.each([
    "https://evil.example",
    "http://evil.example/reports",
    "https://collabspace.huma-volve.com.evil.example/reports",
    "//evil.example",
    "///evil.example",
    "/\\evil.example",
    "/\\/evil.example",
    "/%2f%2fevil.example",
    "/%2F%2Fevil.example",
    "/%5c%5cevil.example",
    "/%5Cevil.example",
    "/reports\nLocation: https://evil.example",
    "/reports\r\nSet-Cookie: session=stolen",
    "/reports\u0000",
    "/reports\t",
    "/login",
    "/signup",
    "/forgot-password",
    "/api/gateway/projects",
    "/_next/static/chunk.js",
    "/reports.json",
    "/favicon.ico",
    "/assets/app.js",
  ])("rejects unsafe target %j", (value) => {
    expect(safeRedirectTarget(value, BASE_URL)).toBe(SAFE_FALLBACK);
  });

  it("rejects a missing target", () => {
    expect(safeRedirectTarget(null, BASE_URL)).toBe(SAFE_FALLBACK);
  });

  it("rejects an empty target", () => {
    expect(safeRedirectTarget("", BASE_URL)).toBe(SAFE_FALLBACK);
  });

  it("returns the caller's fallback for a rejected target", () => {
    expect(safeRedirectTarget("https://evil.example", BASE_URL, null)).toBeNull();
  });
});

describe("buildLoginRedirect", () => {
  it("sets the reason and preserves a valid redirectTo", () => {
    const target = parseTarget(
      buildLoginRedirect(BASE_URL, "auth-required", "/reports?tab=week"),
    );

    expect(target.origin).toBe(BASE_URL);
    expect(target.pathname).toBe("/login");
    expect(target.searchParams.get("reason")).toBe("auth-required");
    expect(target.searchParams.get("redirectTo")).toBe("/reports?tab=week");
  });

  it("omits an off-origin redirectTo", () => {
    const target = parseTarget(
      buildLoginRedirect(BASE_URL, "auth-required", "https://evil.example"),
    );

    expect(target.searchParams.get("reason")).toBe("auth-required");
    expect(target.searchParams.has("redirectTo")).toBe(false);
  });

  it("omits a protocol-relative redirectTo", () => {
    const target = parseTarget(
      buildLoginRedirect(BASE_URL, "session-expired", "//evil.example"),
    );

    expect(target.searchParams.get("reason")).toBe("session-expired");
    expect(target.searchParams.has("redirectTo")).toBe(false);
  });

  it("omits redirectTo when none is supplied", () => {
    const target = parseTarget(buildLoginRedirect(BASE_URL, "insufficient-role"));

    expect(target.searchParams.get("reason")).toBe("insufficient-role");
    expect(target.searchParams.has("redirectTo")).toBe(false);
  });

  it("omits an auth-page redirectTo", () => {
    const target = parseTarget(buildLoginRedirect(BASE_URL, "session-expired", "/login"));

    expect(target.searchParams.get("reason")).toBe("session-expired");
    expect(target.searchParams.has("redirectTo")).toBe(false);
  });
});

describe("redirectReasonFromSearch", () => {
  it.each(KNOWN_REASONS)("accepts the known reason %s", (reason) => {
    expect(redirectReasonFromSearch(`?reason=${reason}`)).toBe(reason);
  });

  it.each([
    "",
    "?reason=",
    "?reason=unknown",
    "?reason=AUTH-REQUIRED",
    "?reason=auth-required-extra",
    "?redirectTo=%2Freports",
  ])("rejects the unknown search %j", (search) => {
    expect(redirectReasonFromSearch(search)).toBeNull();
  });
});
