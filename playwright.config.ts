import { defineConfig, devices } from "@playwright/test";

const PORT = 3012;
const BASE_URL = `http://127.0.0.1:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: BASE_URL,
    trace: "on-first-retry",
    acceptDownloads: true,
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: {
    command: "node e2e/server.mjs",
    url: `${BASE_URL}/`,
    gracefulShutdown: { signal: "SIGTERM", timeout: 10000 },
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
