import { PGlite } from "@electric-sql/pglite";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { coreMigrations, migrationTable, weddings } from "../src/db";

/**
 * A fresh in-memory Postgres with the core migrations applied, as the platform applies them, and
 * one wedding. The connection stays a superuser (platform tables, no row-level security) with that
 * wedding as its default, so rows of wedding tables land there; `withWedding` tests isolation.
 */
export async function testDb() {
  const client = new PGlite();
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: coreMigrations.folder, migrationsTable: migrationTable(coreMigrations.name) });
  const [wedding] = await db.insert(weddings).values({ slug: "test-wedding", config: {} }).returning({ id: weddings.id });
  await db.execute(sql`select set_config('noces.wedding_id', ${wedding!.id}, false)`);
  return { db, weddingId: wedding!.id, close: () => client.close() };
}
