import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    // Tests run against a fictitious wedding, like any app aliases its own wedding.config.ts.
    alias: { "@noces/wedding": fileURLToPath(new URL("./tests/fixtures/wedding.ts", import.meta.url)) },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    env: { SESSION_SECRET: "test-secret-0123456789-0123456789-0123" },
    // PGlite migrations take a few seconds under load.
    hookTimeout: 30_000,
    testTimeout: 30_000,
  },
});
