import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { isAuthEndpoint, request, toGatewayPath } from "@/lib/api/client";
import { AUTH_RESET_EVENT, clientNavigation } from "@/lib/auth/client-redirect";
import { parseEnvelope, unwrapEnvelope } from "@/lib/api/envelope";
import { ApiError } from "@/lib/api/errors";

type FetchMock = ReturnType<
  typeof vi.fn<(input: string | URL | Request, init?: RequestInit) => Promise<Response>>
>;

function stubFetch(body: string, status: number): FetchMock {
  const fetchMock = vi
    .fn<(input: string | URL | Request, init?: RequestInit) => Promise<Response>>()
    .mockResolvedValue(
      new Response(body, { status, headers: { "content-type": "application/json" } }),
    );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function unauthorizedEnvelope(): string {
  return JSON.stringify({ success: false, message: "Unauthorized", data: null });
}

const resetSpy = vi.fn();

beforeEach(() => {
  window.history.pushState({}, "", "/reports?tab=week");
  window.addEventListener(AUTH_RESET_EVENT, resetSpy);
});

afterEach(() => {
  window.removeEventListener(AUTH_RESET_EVENT, resetSpy);
  window.history.pushState({}, "", "/");
  vi.unstubAllGlobals();
});

describe("API envelope", () => {
  it("routes API requests through the local gateway handler", () => {
    expect(toGatewayPath("/projects?status=active")).toBe("/api/gateway/projects?status=active");
    expect(toGatewayPath("/api/v1/tasks/5")).toBe("/api/gateway/tasks/5");
  });

  it("unwraps successful data", () => {
    expect(unwrapEnvelope(parseEnvelope<{ id: number }>({ success: true, message: "ok", data: { id: 7 } }))).toEqual({ id: 7 });
  });

  it("keeps validation errors on unsuccessful envelopes", () => {
    const envelope = parseEnvelope<null>({ success: false, message: "Invalid input", data: null, errors: [{ field: "name", message: "Required" }] });
    expect(() => unwrapEnvelope(envelope)).toThrow(ApiError);
    try { unwrapEnvelope(envelope); } catch (error) { expect(error).toMatchObject({ message: "Invalid input", errors: [{ field: "name" }] }); }
  });

  it("normalizes upstream object-map validation errors", () => {
    const envelope = parseEnvelope<null>({ success: false, message: "Email or password is incorrect.", data: null, errors: { email: ["Email or password is incorrect."] } });
    expect(envelope.errors).toEqual([{ field: "email", message: "Email or password is incorrect." }]);
  });
});

describe("client 401 redirect", () => {
  it("redirects a JSON 401 to login with the current safe target and rejects", async () => {
    const assign = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    stubFetch(unauthorizedEnvelope(), 401);

    await expect(request("/projects")).rejects.toMatchObject({ status: 401 });

    expect(assign).toHaveBeenCalledTimes(1);
    const target = new URL(assign.mock.calls[0]?.[0] ?? "", window.location.origin);
    expect(target.pathname).toBe("/login");
    expect(target.searchParams.get("reason")).toBe("session-expired");
    expect(target.searchParams.get("redirectTo")).toBe("/reports?tab=week");
    expect(resetSpy).toHaveBeenCalledTimes(1);
  });

  it("redirects a non-JSON 401 body and rejects with Invalid JSON response", async () => {
    const assign = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    stubFetch("gateway error", 401);

    await expect(request("/projects")).rejects.toMatchObject({
      status: 401,
      message: "Invalid JSON response",
    });

    expect(assign).toHaveBeenCalledTimes(1);
    expect(resetSpy).toHaveBeenCalledTimes(1);
  });

  it("redirects a malformed-envelope 401 and rejects with Malformed API response", async () => {
    const assign = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    stubFetch("{}", 401);

    await expect(request("/projects")).rejects.toMatchObject({
      status: 401,
      message: "Malformed API response",
    });

    expect(assign).toHaveBeenCalledTimes(1);
    expect(resetSpy).toHaveBeenCalledTimes(1);
  });

  it.each([
    "/auth/login",
    "/api/gateway/auth/session",
    "/api/v1/auth/register?x=1",
    "/gateway/auth/logout/",
    "/api/auth/forgot-password",
  ])("does not redirect on a 401 from auth endpoint %s", async (endpoint) => {
    const assign = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    stubFetch(unauthorizedEnvelope(), 401);

    await expect(request(endpoint)).rejects.toMatchObject({ status: 401 });

    expect(assign).not.toHaveBeenCalled();
    expect(resetSpy).not.toHaveBeenCalled();
  });

  it("does not classify a non-auth endpoint under /auth as an auth endpoint", () => {
    expect(isAuthEndpoint("/auth/password")).toBe(false);
  });

  it("does not redirect on a 403", async () => {
    const assign = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    stubFetch(JSON.stringify({ success: false, message: "Forbidden", data: null }), 403);

    await expect(request("/projects")).rejects.toMatchObject({
      status: 403,
      message: "Forbidden",
    });

    expect(assign).not.toHaveBeenCalled();
    expect(resetSpy).not.toHaveBeenCalled();
  });

  it("does not redirect on a 200", async () => {
    const assign = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    stubFetch(JSON.stringify({ success: true, message: "ok", data: { id: 7 } }), 200);

    await expect(request<{ id: number }>("/projects")).resolves.toEqual({ id: 7 });

    expect(assign).not.toHaveBeenCalled();
    expect(resetSpy).not.toHaveBeenCalled();
  });

  it("does not redirect a 401 while the current path is /login", async () => {
    const assign = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    window.history.pushState({}, "", "/login");
    stubFetch(unauthorizedEnvelope(), 401);

    await expect(request("/projects")).rejects.toMatchObject({ status: 401 });

    expect(assign).not.toHaveBeenCalled();
    expect(resetSpy).not.toHaveBeenCalled();
  });
});
