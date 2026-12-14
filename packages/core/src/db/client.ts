import { drizzle } from "drizzle-orm/postgres-js";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import postgres from "postgres";

/** Any Drizzle Postgres database (postgres-js in production, PGlite in tests). */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type NocesDb = PgDatabase<PgQueryResultHKT, any>;

let db: NocesDb | undefined;

/** The wedding's database, from DATABASE_URL; one connection pool per server instance. */
export function getDb(): NocesDb {
  if (db) return db;
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  // prepare: false keeps the pool compatible with transaction poolers (Supabase, Neon).
  db = drizzle(postgres(url, { max: 5, prepare: false }));
  return db;
}
