import { defineConfig, devices } from "@playwright/test";
import { E2E } from "./e2e/fixtures";

const baseURL = `http://localhost:${E2E.port}`;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "mobile", use: { ...devices["iPhone 13"], browserName: "webkit" } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `pnpm build && pnpm next start --port ${E2E.port}`,
    url: `${baseURL}/fr/acces`,
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      DATABASE_URL: E2E.databaseUrl,
      SESSION_SECRET: E2E.sessionSecret,
      // Production build served over http://localhost: WebKit refuses Secure cookies there.
      NOCES_ALLOW_INSECURE_COOKIE: "1",
    },
  },
});
