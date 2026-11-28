import { defineConfig, devices } from "@playwright/test";

const localBaseURL = "http://localhost:3000";
const mockUpstreamURL = "http://127.0.0.1:4001";
const baseURL = process.env["PLAYWRIGHT_BASE_URL"] ?? localBaseURL;

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: process.env["CI"] ? 2 : 0,
  reporter: "list",
  expect: { timeout: 20_000 },
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: [
    {
      command: "node tests/e2e/upstream-stub.mjs",
      url: `${mockUpstreamURL}/api/v1/auth/me`,
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: "npm run dev -- --hostname localhost --port 3000",
      url: localBaseURL,
      env: { NEXT_PUBLIC_API_BASE_URL: mockUpstreamURL },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
