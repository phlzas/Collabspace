import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/gateway/[...path]/route";
import { API_BASE_URL, API_PREFIX, ROLE_COOKIE, TOKEN_COOKIE } from "@/lib/api/config";

type FetchMock = ReturnType<
  typeof vi.fn<(input: string | URL | Request, init?: RequestInit) => Promise<Response>>
>;

function createRequest(path: string): NextRequest {
  return new NextRequest(`http://localhost/api/gateway/${path}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email: "new@example.test", password: "Secret123!" }),
  });
}

function createContext(path: readonly string[]) {
  return { params: Promise.resolve({ path }) };
}

function upstreamResponse(): Response {
  return new Response(
    JSON.stringify({ success: false, message: "Validation failed", data: null }),
    { status: 422, headers: { "content-type": "application/json" } },
  );
}

function createAuthenticatedRequest(path: string, token: string, role: string): NextRequest {
  return new NextRequest(`http://localhost/api/gateway/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: `${TOKEN_COOKIE}=${token}; ${ROLE_COOKIE}=${encodeURIComponent(role)}`,
    },
    body: JSON.stringify({ email: "new@example.test", password: "Secret123!" }),
  });
}

function statusResponse(status: number): Response {
  const ok = status < 400;
  return new Response(
    JSON.stringify({
      success: ok,
      message: ok ? "OK" : "Unauthorized",
      data: ok ? {} : null,
    }),
    { status, headers: { "content-type": "application/json" } },
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("gateway auth token gate", () => {
  it("forwards unauthenticated POST /api/gateway/auth/register to upstream", async () => {
    const fetchMock: FetchMock = vi
      .fn<(input: string | URL | Request, init?: RequestInit) => Promise<Response>>()
      .mockResolvedValue(upstreamResponse());
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      createRequest("auth/register"),
      createContext(["auth", "register"]),
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `${API_BASE_URL.replace(/\/$/u, "")}${API_PREFIX}/auth/register`,
    );
    expect(response.status).toBe(422);
  });

  it("returns 401 without forwarding for private POST /api/gateway/projects", async () => {
    const fetchMock: FetchMock = vi.fn<
      (input: string | URL | Request, init?: RequestInit) => Promise<Response>
    >();
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(createRequest("projects"), createContext(["projects"]));

    expect(response.status).toBe(401);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("deletes both auth cookies when upstream rejects a stale token with 401", async () => {
    const fetchMock: FetchMock = vi
      .fn<(input: string | URL | Request, init?: RequestInit) => Promise<Response>>()
      .mockResolvedValue(statusResponse(401));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      createAuthenticatedRequest("projects", "stale-token", "Team Member"),
      createContext(["projects"]),
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(401);
    expect(response.cookies.get(TOKEN_COOKIE)?.value).toBe("");
    expect(response.cookies.get(TOKEN_COOKIE)?.expires).toEqual(new Date(0));
    expect(response.cookies.get(ROLE_COOKIE)?.value).toBe("");
    expect(response.cookies.get(ROLE_COOKIE)?.expires).toEqual(new Date(0));
  });

  it("forwards public auth/forgot-password without a token", async () => {
    const fetchMock: FetchMock = vi
      .fn<(input: string | URL | Request, init?: RequestInit) => Promise<Response>>()
      .mockResolvedValue(statusResponse(200));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      createRequest("auth/forgot-password"),
      createContext(["auth", "forgot-password"]),
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe(
      `${API_BASE_URL.replace(/\/$/u, "")}${API_PREFIX}/auth/forgot-password`,
    );
    expect(response.status).toBe(200);
  });

  it("forwards an upstream 403 without deleting auth cookies", async () => {
    const fetchMock: FetchMock = vi
      .fn<(input: string | URL | Request, init?: RequestInit) => Promise<Response>>()
      .mockResolvedValue(statusResponse(403));
    vi.stubGlobal("fetch", fetchMock);

    const response = await POST(
      createAuthenticatedRequest("projects", "valid-token", "Team Member"),
      createContext(["projects"]),
    );

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(response.status).toBe(403);
    expect(response.cookies.get(TOKEN_COOKIE)).toBeUndefined();
    expect(response.cookies.get(ROLE_COOKIE)).toBeUndefined();
  });
});
