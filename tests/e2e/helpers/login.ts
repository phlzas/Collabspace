import { expect, type Page } from "@playwright/test";

/** Known workspace credential used by every E2E flow. */
export const TEST_EMAIL = "abanoubtalaat555@gmail.com";
export const TEST_PASSWORD = "NewPassword123";

const TOKEN_COOKIE = "collabspace_token";

interface E2eTask {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly status: string;
  readonly priority: string;
  readonly due_date: string;
}

const primaryProject = {
  id: "prj-001",
  name: "Collabspace Launch",
  description: "Coordinate the competition build",
  status: "active",
};

const projects = [
  primaryProject,
  {
    id: "prj-002",
    name: "Mobile Experience",
    description: "Responsive screens and navigation",
    status: "planning",
  },
];

const initialTasks: readonly E2eTask[] = [
  {
    id: "tsk-001",
    title: "Implement authentication",
    description: "Sign-in flow and session cookies",
    status: "Pending",
    priority: "High",
    due_date: "2026-11-30",
  },
  {
    id: "tsk-002",
    title: "Build project overview",
    description: "Project details screen",
    status: "In Progress",
    priority: "Medium",
    due_date: "2026-12-05",
  },
];

const sessionUser = {
  id: "usr-001",
  name: "Aban Oubtalaat",
  email: TEST_EMAIL,
  role: "Team Member",
};

function envelope<T>(data: T): { success: true; message: string; data: T } {
  return { success: true, message: "OK", data };
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return value as Record<string, unknown>;
}

/**
 * Replaces the remote API with deterministic fixtures so the browser flows are
 * isolated from upstream availability. The real credential is still submitted
 * through the login form; only the network boundary is stubbed.
 */
export async function installApiStubs(page: Page): Promise<void> {
  let tasks: E2eTask[] = initialTasks.map((task) => ({ ...task }));

  await page.route("**/api/auth/login", async (route) => {
    const body = asRecord(route.request().postDataJSON());
    if (body["email"] !== TEST_EMAIL || body["password"] !== TEST_PASSWORD) {
      await route.fulfill({
        status: 401,
        contentType: "application/json",
        body: JSON.stringify({ success: false, message: "Invalid credentials", data: null }),
      });
      return;
    }
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      // The middleware only needs a token cookie to allow the protected routes.
      headers: { "set-cookie": `${TOKEN_COOKIE}=e2e-token; Path=/; HttpOnly; SameSite=Lax` },
      body: JSON.stringify(envelope(sessionUser)),
    });
  });

  await page.route("**/api/auth/session", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(envelope({ authenticated: true, user: sessionUser, role: sessionUser.role })),
    });
  });

  await page.route("**/api/gateway/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;

    const statusMatch = /^\/api\/gateway\/tasks\/([^/]+)\/status$/.exec(path);
    if (request.method() === "PATCH" && statusMatch !== null) {
      const id = statusMatch[1] ?? "";
      const body = asRecord(request.postDataJSON());
      const status = typeof body["status"] === "string" ? body["status"] : "";
      tasks = tasks.map((task) => (task.id === id ? { ...task, status } : task));
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(envelope({ updated: true })),
      });
      return;
    }

    if (path === "/api/gateway/projects") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(envelope(projects)),
      });
      return;
    }

    if (path.endsWith("/tasks/kanban")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(envelope(tasks)),
      });
      return;
    }

    if (path.endsWith("/overview")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(envelope({ project: primaryProject, members: [sessionUser] })),
      });
      return;
    }

    if (path === "/api/gateway/dashboard") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(envelope({ stats: { pending_tasks: 2 }, projects, tasks })),
      });
      return;
    }

    if (path === "/api/gateway/notifications/unread-count") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(envelope({ count: 0 })),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify(envelope([])),
    });
  });
}

/** Signs in through the real login form and waits for the dashboard redirect. */
export async function login(page: Page): Promise<void> {
  await installApiStubs(page);
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Sign in to your workspace" })).toBeVisible();
  await page.getByLabel("Email address").fill(TEST_EMAIL);
  await page.getByLabel("Password").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL((url) => url.pathname === "/");
}
