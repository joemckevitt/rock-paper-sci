import { defineConfig, devices } from "@playwright/test";

// End-to-end smoke test against a running server, by default the Render deploy.
// Run against local dev with: BASE_URL=http://localhost:3000 npm run test:e2e
export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  // A free Render instance takes about a minute to wake from sleep
  timeout: 120_000,
  expect: { timeout: 10_000 },
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: process.env.BASE_URL ?? "https://rps-api-nrwa.onrender.com",
    navigationTimeout: 90_000,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
});
