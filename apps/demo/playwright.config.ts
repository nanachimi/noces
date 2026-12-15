import { defineConfig, devices } from "@playwright/test";
import { contextOptions, E2E } from "./e2e/fixtures";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  // Every page and request at the demo wedding's own address, through the host proxy.
  use: { ...contextOptions(), trace: "retain-on-failure" },
  projects: [
    { name: "mobile", use: { ...devices["iPhone 13"], browserName: "webkit" } },
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } } },
  ],
  webServer: {
    command: `pnpm exec tsx e2e/prepare.ts && pnpm build && pnpm next start --port ${E2E.port}`,
    // The root domain serves the demo wedding too (NOCES_DEFAULT_WEDDING): Node reaches it there.
    url: `http://localhost:${E2E.port}/fr/acces`,
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      DATABASE_URL: E2E.databaseUrl,
      SESSION_SECRET: E2E.sessionSecret,
      NOCES_ROOT_DOMAIN: "localhost",
      NOCES_DEFAULT_WEDDING: "camille-sacha",
      NOCES_STORAGE_DIR: E2E.storageDir,
      // Production build served over http://localhost: WebKit refuses Secure cookies there.
      NOCES_ALLOW_INSECURE_COOKIE: "1",
    },
  },
});
