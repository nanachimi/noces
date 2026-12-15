import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Tests run with the modules of a fictitious app, like any app aliases its own noces.config.ts.
    alias: { "@noces/app": fileURLToPath(new URL("./tests/fixtures/app.ts", import.meta.url)) },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    env: { SESSION_SECRET: "test-secret-0123456789-0123456789-0123" },
    // PGlite migrations take a few seconds under load.
    hookTimeout: 30_000,
    testTimeout: 30_000,
  },
});
