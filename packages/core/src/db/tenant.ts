import { sql } from "drizzle-orm";
import type { NocesDb } from "./client";

/** Role of the queries of one wedding: no superuser, no row-level security bypass (migration 0001). */
export const TENANT_ROLE = "noces_tenant";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Runs `fn` in a transaction bound to one wedding: queries run as `noces_tenant`, row-level
 * security shows them only that wedding's rows, and new rows get its `wedding_id`. Every query
 * about a wedding's guests, codes or journal goes through here; only platform tables (weddings,
 * accounts, memberships) are read outside.
 */
export async function withWedding<T>(db: NocesDb, weddingId: string, fn: (tx: NocesDb) => Promise<T>): Promise<T> {
  if (!UUID.test(weddingId)) throw new Error(`[noces] not a wedding id: ${weddingId}`);
  return db.transaction(async (tx) => {
    await tx.execute(sql`select set_config('role', ${TENANT_ROLE}, true), set_config('noces.wedding_id', ${weddingId}, true)`);
    return fn(tx);
  });
}
