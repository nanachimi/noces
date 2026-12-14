import { PGlite } from "@electric-sql/pglite";
import { coreMigrations, migrationTable } from "@noces/core/db";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { guestsMigrations } from "../src/db/migrations";

/** A fresh in-memory Postgres with core's then this module's migrations, as a wedding app applies them. */
export async function testDb() {
  const client = new PGlite();
  const db = drizzle(client);
  for (const pkg of [coreMigrations, guestsMigrations]) await migrate(db, { migrationsFolder: pkg.folder, migrationsTable: migrationTable(pkg.name) });
  return { db, close: () => client.close() };
}
