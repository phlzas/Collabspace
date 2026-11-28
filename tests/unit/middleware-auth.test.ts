import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/api/config";
import type { Role } from "@/types/entities";
import { middleware } from "../../src/middleware";

const ORIGIN = "http://localhost:3000";

function makeRequest(path: string, token?: string): NextRequest {
  const headers = new Headers();
  if (token !== undefined) headers.set("cookie", `${TOKEN_COOKIE}=${token}`);
  return new NextRequest(new URL(path, ORIGIN), { headers });
}

function sessionResponse(role: Role | null, status: number): Response {
  const ok = status === 200;
  return new Response(
    JSON.stringify({
      success: ok,
      message: ok ? "" : "Unauthorized",
      data: ok ? { id: "1", name: "A", email: "a@b.c", role } : null,
    }),
    { status, headers: { "content-type": "application/json" } },
  );
}

function stubSession(role: Role | null, status = 200) {
  const fetchMock = vi.fn(async () => sessionResponse(role, status));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function loginTarget(response: Response): URL {
  const location = response.headers.get("location");
  expect(location).not.toBeNull();
  return new URL(location ?? "", ORIGIN);
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("middleware auth redirects", () => {
  it("redirects an anonymous protected deep link with auth-required and redirectTo", async () => {
    const fetchMock = stubSession(null);

    const response = await middleware(makeRequest("/reports?tab=week"));

    expect(response.status).toBe(307);
    const target = loginTarget(response);
    expect(target.pathname).toBe("/login");
    expect(target.searchParams.get("reason")).toBe("auth-required");
    expect(target.searchParams.get("redirectTo")).toBe("/reports?tab=week");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("redirects a stale token on an ungated path with session-expired", async () => {
    stubSession(null, 401);

    const response = await middleware(makeRequest("/", "stale-token"));

    const target = loginTarget(response);
    expect(target.pathname).toBe("/login");
    expect(target.searchParams.get("reason")).toBe("session-expired");
  });

  it("redirects a valid member away from a role-gated path without redirectTo", async () => {
    stubSession("Team Member");

    const response = await middleware(makeRequest("/reports", "member-token"));

    const target = loginTarget(response);
    expect(target.pathname).toBe("/login");
    expect(target.searchParams.get("reason")).toBe("insufficient-role");
    expect(target.searchParams.has("redirectTo")).toBe(false);
  });

  it("allows a valid administrator through with the resolved path header", async () => {
    stubSession("Administrator");

    const response = await middleware(makeRequest("/reports", "admin-token"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    const pathHeader =
      response.headers.get("x-collabspace-path") ??
      response.headers.get("x-middleware-request-x-collabspace-path");
    expect(pathHeader).toBe("/reports");
  });

  it("allows anonymous access to /forgot-password", async () => {
    const fetchMock = stubSession(null);

    const response = await middleware(makeRequest("/forgot-password"));

    expect(response.status).toBe(200);
    expect(response.headers.get("location")).toBeNull();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
