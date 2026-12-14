import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { migrationTable, type PackageMigrations } from "./migrations";

/**
 * Applies the migrations of core and of every enabled module, in order, each with its own history
 * table. Idempotent: run it after every deployment or `git pull`.
 */
export async function migrateWedding(url: string, packages: PackageMigrations[]) {
  const client = postgres(url, { max: 1, onnotice: () => {} });
  try {
    const db = drizzle(client);
    for (const pkg of packages) await migrate(db, { migrationsFolder: pkg.folder, migrationsTable: migrationTable(pkg.name) });
  } finally {
    await client.end();
  }
}
