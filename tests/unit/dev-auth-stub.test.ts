import type { Server } from "node:http";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createDevAuthStub } from "../../scripts/dev-auth-stub.mjs";

const EMAIL = "abanoubtalaat555@gmail.com";
const PASSWORD = "NewPassword123";

let server: Server;
let baseUrl: string;

beforeAll(async () => {
  server = createDevAuthStub();
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("Dev auth stub did not bind to a TCP port");
  }
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => {
    server.close((error) => (error === undefined ? resolve() : reject(error)));
  });
});

function loginBody(password: string): string {
  return JSON.stringify({ email: EMAIL, password, remember: false });
}

describe("dev auth stub", () => {
  it("returns a token and user envelope for the E2E credentials", async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: loginBody(PASSWORD),
    });

    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(body).toMatchObject({
      success: true,
      message: "OK",
      data: {
        token: "e2e-token",
        user: { id: "usr-001", name: "Aban Oubtalaat", email: EMAIL, role: "Team Member" },
      },
    });
  });

  it("accepts the E2E token on /auth/me", async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: "Bearer e2e-token" },
    });

    expect(response.status).toBe(200);
    const body: unknown = await response.json();
    expect(body).toMatchObject({
      success: true,
      data: { authenticated: true, user: { email: EMAIL, role: "Team Member" } },
    });
  });

  it("rejects a wrong password with a 401 field error", async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: loginBody("WrongPassword123"),
    });

    expect(response.status).toBe(401);
    const body: unknown = await response.json();
    expect(body).toMatchObject({
      success: false,
      data: null,
      errors: [{ field: "email", message: "Email or password is incorrect." }],
    });
  });

  it("rejects a missing token on /auth/me", async () => {
    const response = await fetch(`${baseUrl}/api/v1/auth/me`);

    expect(response.status).toBe(401);
    const body: unknown = await response.json();
    expect(body).toMatchObject({ success: false, data: null });
  });

  it("serves minimal dashboard fixtures without gateway errors", async () => {
    const paths = [
      "/api/v1/dashboard",
      "/api/v1/projects",
      "/api/v1/tasks/kanban",
      "/api/v1/notifications/unread-count",
    ];

    for (const path of paths) {
      const response = await fetch(`${baseUrl}${path}`, {
        headers: { Authorization: "Bearer e2e-token" },
      });
      expect(response.status).toBe(200);
      const body: unknown = await response.json();
      expect(body).toMatchObject({ success: true, message: "OK" });
    }
  });
});
