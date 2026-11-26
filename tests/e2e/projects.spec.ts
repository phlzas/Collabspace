import { expect, test } from "@playwright/test";
import { login } from "./helpers/login";

test.describe("projects", () => {
  test("renders the projects list with the workspace projects", async ({ page }) => {
    await login(page);
    await page.goto("/projects");

    await expect(page.getByRole("heading", { name: "Projects", exact: true })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Collabspace Launch" })).toBeVisible();
    await expect(page.getByRole("cell", { name: "Mobile Experience" })).toBeVisible();
  });

  test("renders the project detail overview", async ({ page }) => {
    await login(page);
    await page.goto("/projects/prj-001");

    await expect(page.getByText("PROJECT OVERVIEW")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Collabspace Launch" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Project team" })).toBeVisible();
  });
});
