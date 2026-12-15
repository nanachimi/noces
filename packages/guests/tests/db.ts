import { PGlite } from "@electric-sql/pglite";
import { coreMigrations, migrationTable, weddings, withWedding } from "@noces/core/db";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { guestsMigrations } from "../src/db/migrations";

/**
 * A fresh in-memory Postgres with core's then this module's migrations, as the platform applies
 * them, and one wedding: the connection's default wedding (rows land there), and `other`, a second
 * wedding to check that nothing crosses over (`asOther` runs with row-level security).
 */
export async function testDb() {
  const client = new PGlite();
  const db = drizzle(client);
  for (const pkg of [coreMigrations, guestsMigrations]) await migrate(db, { migrationsFolder: pkg.folder, migrationsTable: migrationTable(pkg.name) });
  const [mine, other] = await db.insert(weddings).values([{ slug: "test-wedding", config: {} }, { slug: "other-wedding", config: {} }]).returning({ id: weddings.id });
  await db.execute(sql`select set_config('noces.wedding_id', ${mine!.id}, false)`);
  return {
    db,
    weddingId: mine!.id,
    otherId: other!.id,
    /** Runs `fn` as the wedding's own queries do (row-level security on). */
    asMine: <T>(fn: (tx: typeof db) => Promise<T>) => withWedding(db, mine!.id, fn as never) as Promise<T>,
    asOther: <T>(fn: (tx: typeof db) => Promise<T>) => withWedding(db, other!.id, fn as never) as Promise<T>,
    close: () => client.close(),
  };
}
