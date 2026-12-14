import { defineConfig } from "drizzle-kit";

// Generates this package's migrations only (`pnpm db:generate --name <name>`); a wedding app applies them after core's.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./drizzle",
});
