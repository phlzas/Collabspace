import { expect, test } from "@playwright/test";
import { login } from "./helpers/login";

test.describe("authentication", () => {
  test("signs in with the known credential and redirects to the dashboard", async ({ page }) => {
    await login(page);

    await expect(page).toHaveURL((url) => url.pathname === "/");
    await expect(page.getByText("Pending Tasks")).toBeVisible();
    await expect(page.getByText("Aban Oubtalaat")).toBeVisible();
  });
});
