import { expect, test, type Page } from "@playwright/test";
import { installApiStubs, login, TEST_EMAIL, TEST_PASSWORD } from "./helpers/login";

const PROTECTED_DEEP_LINKS = [
  "/reports",
  "/settings/users",
  "/projects/prj-001/tasks",
] as const;

async function expectLoginReason(page: Page, reason: string): Promise<void> {
  await expect(page).toHaveURL(
    (url) => url.pathname === "/login" && url.searchParams.get("reason") === reason,
  );
}

async function signIn(page: Page): Promise<void> {
  await page.getByLabel("Email address").fill(TEST_EMAIL);
  await page.getByLabel("Password").fill(TEST_PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("auth route guard", () => {
  for (const path of PROTECTED_DEEP_LINKS) {
    test(`redirects an anonymous deep link to ${path} before protected UI renders`, async ({ page }) => {
      await page.goto(path);

      await expectLoginReason(page, "auth-required");
      await expect(page).toHaveURL(
        (url) => url.searchParams.get("redirectTo") === path,
      );

      await expect(page.locator("header.topbar")).toHaveCount(0);
      await expect(page.locator(".app-main")).toHaveCount(0);
      await expect(page.getByText("Pending Tasks")).not.toBeVisible();
      await expect(page.getByText("Access restricted")).not.toBeVisible();
    });
  }

  test("returns to the original path after signing in with a valid redirectTo", async ({ page }) => {
    await installApiStubs(page);
    await page.goto("/login?reason=auth-required&redirectTo=%2Fteams");
    await expect(page.getByRole("heading", { name: "Sign in to your workspace" })).toBeVisible();

    await signIn(page);

    await expect(page).toHaveURL((url) => url.pathname === "/teams");
    await expect(page.locator(".app-main")).toBeVisible();
  });

  test("does not preserve redirectTo when the role is insufficient", async ({ page }) => {
    await login(page);
    await page.goto("/reports");

    await expectLoginReason(page, "insufficient-role");
    await expect(page).toHaveURL((url) => !url.searchParams.has("redirectTo"));
  });

  test("cannot navigate off-origin through redirectTo", async ({ page }) => {
    await installApiStubs(page);
    await page.goto("/login?reason=auth-required&redirectTo=https%3A%2F%2Fevil.example");
    await expect(page.getByRole("heading", { name: "Sign in to your workspace" })).toBeVisible();
    const origin = new URL(page.url()).origin;

    await signIn(page);

    await expect(page).toHaveURL((url) => url.origin === origin && url.pathname === "/");
    await expect(page).toHaveURL((url) => url.hostname !== "evil.example");
  });
});
