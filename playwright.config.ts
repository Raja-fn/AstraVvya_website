import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.PORT ?? 3200);

const mock = "http://localhost:54399";

/**
 * Uses the installed Chrome and a mock backend (e2e/backend.mts), never the
 * live one. Build first with npm run build:e2e.
 */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  // Two Chromes and the server fit in a couple of gigabytes.
  workers: 2,
  reporter: "list",
  timeout: 30_000,
  expect: { timeout: 7_000 },
  // Something basic is wrong: stop instead of waiting for every timeout.
  maxFailures: 6,
  use: {
    actionTimeout: 7_000,
    navigationTimeout: 12_000,
    baseURL: `http://localhost:${port}`,
    channel: "chrome",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "phone", use: { ...devices["Pixel 7"], channel: "chrome" } },
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], channel: "chrome", viewport: { width: 1280, height: 900 } },
    },
  ],
  webServer: [
    { command: "npx tsx e2e/backend.mts", port: 54399, reuseExistingServer: true },
    {
      command: `npx next start -p ${port}`,
      port,
      reuseExistingServer: true,
      env: {
        NEXT_DIST_DIR: ".next-e2e",
        NEXT_PUBLIC_SUPABASE_URL: mock,
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "test",
      },
    },
  ],
});
