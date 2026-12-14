import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { coreMigrations, migrationTable } from "../src/db";

/** A fresh in-memory Postgres with the core migrations applied, as a wedding app would apply them. */
export async function testDb() {
  const client = new PGlite();
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: coreMigrations.folder, migrationsTable: migrationTable(coreMigrations.name) });
  return { db, close: () => client.close() };
}
