/*
 * Test database, before the test server starts (Playwright starts it before the global setup, and
 * every page reads its wedding from the database): migrations, then the two demo weddings imported
 * with their pictures. Run by the `webServer` command with its environment.
 */
import { coreMigrations, getDb } from "@noces/core/db";
import { migrateWedding } from "@noces/core/db/migrate";
import { join } from "node:path";
import { importWeddingFolder } from "../lib/import";
import { modules } from "../noces.config";

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set");
try {
  await migrateWedding(url, [coreMigrations, ...modules.flatMap((m) => (m.migrations ? [m.migrations] : []))]);
} catch (error) {
  throw new Error(`Test database unreachable (${url}). Run \`pnpm db:up\` at the repository root.\n${String(error)}`);
}
for (const slug of ["camille-sacha", "noa-eli"]) await importWeddingFolder(getDb(), join(import.meta.dirname, "..", "weddings", slug));
console.log("Test database ready.");
process.exit(0);
