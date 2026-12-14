import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { PackageMigrations } from "@noces/core/db";

/**
 * Migrations of the guests module, applied after core's (`migrateWedding`). The folder is computed
 * without `new URL(…, import.meta.url)`, which bundlers would take for a file to bundle: this
 * object is part of the module, read by proxy.ts too.
 */
export const guestsMigrations: PackageMigrations = {
  name: "guests",
  folder: join(dirname(fileURLToPath(import.meta.url)), "..", "..", "drizzle"),
};
