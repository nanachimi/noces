import { defineConfig } from "drizzle-kit";

// Generates this package's migrations only (`pnpm db:generate`); a wedding app applies them.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
});
