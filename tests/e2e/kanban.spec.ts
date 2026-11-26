import { expect, test } from "@playwright/test";
import { login } from "./helpers/login";

test.describe("kanban", () => {
  test("moving a task to Completed updates its board column", async ({ page }) => {
    await login(page);
    await page.goto("/projects/prj-001/tasks");

    await expect(page.getByRole("heading", { name: "Tasks", exact: true })).toBeVisible();

    const inProgressColumn = page.locator(".kanban-column").filter({
      has: page.locator(".kanban-heading", { hasText: "In progress" }),
    });
    const completedColumn = page.locator(".kanban-column").filter({
      has: page.locator(".kanban-heading", { hasText: "Completed" }),
    });

    const card = inProgressColumn.locator(".task-card").filter({ hasText: "Build project overview" });
    await expect(card).toBeVisible();

    await card.getByRole("combobox", { name: "Move Build project overview to status" }).selectOption("Completed");

    await expect(completedColumn.locator(".task-card").filter({ hasText: "Build project overview" })).toBeVisible();
    await expect(page.getByText("Task moved")).toBeVisible();
  });
});
