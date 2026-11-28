import { act, render, screen, waitFor } from "@testing-library/react";
import { renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AUTH_RESET_EVENT, clientNavigation, redirectToLogin } from "@/lib/auth/client-redirect";
import { RoleGuard } from "@/components/common/role-guard";
import type { RoleGuardProps } from "@/components/common/role-guard";
import { jsx } from "react/jsx-runtime";

const replaceMock = vi.fn();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock }),
}));

vi.mock("@/lib/hooks/use-auth", () => ({
  useAuth: vi.fn(),
}));

import { useAuth } from "@/lib/hooks/use-auth";

const mockedUseAuth = vi.mocked(useAuth);

type UseAuthModuleShape = { readonly useAuth: typeof useAuth };

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("redirectToLogin", () => {
  it("dispatches reset event and navigates to login with reason and current path", () => {
    window.history.pushState({}, "", "/projects?tab=active");
    const assignSpy = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    const resetListener = vi.fn();
    window.addEventListener(AUTH_RESET_EVENT, resetListener);

    redirectToLogin("session-expired");

    expect(resetListener).toHaveBeenCalledTimes(1);
    expect(assignSpy).toHaveBeenCalledTimes(1);
    const target = new URL(String(assignSpy.mock.calls[0]?.[0]), "http://localhost");
    expect(target.pathname).toBe("/login");
    expect(target.searchParams.get("reason")).toBe("session-expired");
    expect(target.searchParams.get("redirectTo")).toBe("/projects?tab=active");

    window.removeEventListener(AUTH_RESET_EVENT, resetListener);
  });

  it("uses injected options without redirectTo and without reset event", () => {
    window.history.pushState({}, "", "/settings");
    const navigate = vi.fn();
    const resetListener = vi.fn();
    window.addEventListener(AUTH_RESET_EVENT, resetListener);

    redirectToLogin("insufficient-role", { redirectTo: null, reset: false, navigate });

    expect(resetListener).not.toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledTimes(1);
    const target = new URL(String(navigate.mock.calls[0]?.[0]), "http://localhost");
    expect(target.pathname).toBe("/login");
    expect(target.searchParams.get("reason")).toBe("insufficient-role");
    expect(target.searchParams.has("redirectTo")).toBe(false);

    window.removeEventListener(AUTH_RESET_EVENT, resetListener);
  });

  it("does not navigate or dispatch on public auth path", () => {
    window.history.pushState({}, "", "/login");
    const assignSpy = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    const resetListener = vi.fn();
    window.addEventListener(AUTH_RESET_EVENT, resetListener);

    redirectToLogin("session-expired");

    expect(resetListener).not.toHaveBeenCalled();
    expect(assignSpy).not.toHaveBeenCalled();

    window.removeEventListener(AUTH_RESET_EVENT, resetListener);
  });
});

describe("useAuth", () => {
  it("marks session invalid and redirects on 401", async () => {
    const actual = await vi.importActual<UseAuthModuleShape>("@/lib/hooks/use-auth");
    window.history.pushState({}, "", "/dashboard");
    const assignSpy = vi.spyOn(clientNavigation, "assign").mockImplementation(() => undefined);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ status: 401, ok: false }));

    const { result } = renderHook(() => actual.useAuth());
    await act(async () => {
      await result.current.refresh();
    });

    await waitFor(() => {
      expect(result.current.status).toBe("invalid");
      expect(result.current.user).toBeNull();
    });
    expect(assignSpy).toHaveBeenCalled();
    const target = new URL(String(assignSpy.mock.calls[0]?.[0]), "http://localhost");
    expect(target.searchParams.get("reason")).toBe("session-expired");
  });
});

describe("RoleGuard", () => {
  it("redirects invalid session to login and dispatches reset event", async () => {
    window.history.pushState({}, "", "/reports?tab=week");
    const resetListener = vi.fn();
    window.addEventListener(AUTH_RESET_EVENT, resetListener);
    mockedUseAuth.mockReturnValue({
      user: null,
      status: "invalid",
      refresh: vi.fn().mockResolvedValue(undefined),
    });

    render(
      jsx(RoleGuard, {
        allow: ["Administrator"] as const,
        children: jsx("div", { children: "secret" }),
      } satisfies RoleGuardProps),
    );

    await waitFor(() => {
      expect(replaceMock).toHaveBeenCalled();
    });
    expect(screen.queryByText("secret")).not.toBeInTheDocument();
    expect(resetListener).toHaveBeenCalledTimes(1);
    const target = new URL(String(replaceMock.mock.calls[0]?.[0]), "http://localhost");
    expect(target.pathname).toBe("/login");
    expect(target.searchParams.get("reason")).toBe("session-expired");
    expect(target.searchParams.get("redirectTo")).toBe("/reports?tab=week");

    window.removeEventListener(AUTH_RESET_EVENT, resetListener);
  });
});
