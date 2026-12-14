import { and, count, desc, eq, ne, sql, sum } from "drizzle-orm";
import { hashCode, matchesHash, MAX_CODE_LENGTH, MIN_CODE_LENGTH, normalizeCode } from "../access/code";
import { encryptCode } from "../access/cipher";
import type { NocesDb } from "../db/client";
import { accessCodeEntries, accessCodes } from "../db/schema";

/*
 * Collective codes in the back-office: create, rename, change the code (same row and id: open
 * sessions and links derived from the id stay valid), show it, enable or disable, test flag.
 */

export type CodeInput = { label: string; code: string; level: string; isTest: boolean; maxUses: number | null };
export type CodeError = "label" | "length" | "duplicate" | "uses" | "level" | "notFound";

async function isTaken(db: NocesDb, normalized: string, exceptId?: string) {
  const rows = await db
    .select({ hash: accessCodes.codeHash })
    .from(accessCodes)
    .where(exceptId ? and(eq(accessCodes.kind, "collective"), ne(accessCodes.id, exceptId)) : eq(accessCodes.kind, "collective"));
  for (const row of rows) if (row.hash && (await matchesHash(normalized, row.hash))) return true;
  return false;
}

export async function createCollectiveCode(db: NocesDb, input: CodeInput, levels: readonly string[]): Promise<{ ok: true; id: string } | { ok: false; error: CodeError }> {
  const label = input.label.trim().slice(0, 120);
  const normalized = normalizeCode(input.code);
  if (!label) return { ok: false, error: "label" };
  if (normalized.length < MIN_CODE_LENGTH || normalized.length > MAX_CODE_LENGTH) return { ok: false, error: "length" };
  if (!levels.includes(input.level)) return { ok: false, error: "level" };
  if (input.maxUses !== null && (!Number.isInteger(input.maxUses) || input.maxUses < 1)) return { ok: false, error: "uses" };
  if (await isTaken(db, normalized)) return { ok: false, error: "duplicate" };
  const [row] = await db
    .insert(accessCodes)
    .values({ label, level: input.level, codeHash: await hashCode(input.code), codeCipher: encryptCode(input.code.trim()), isTest: input.isTest, maxUses: input.maxUses })
    .returning({ id: accessCodes.id });
  return { ok: true, id: row!.id };
}

export type ChangeCodeResult = { ok: true; changed: boolean } | { ok: false; error: "length" | "duplicate" | "notFound" };

/** Changes the text of a collective code; the same code (case or spaces aside) only refreshes the display. */
export async function changeCollectiveCodeValue(db: NocesDb, id: string, raw: string): Promise<ChangeCodeResult> {
  const value = raw.trim();
  const normalized = normalizeCode(value);
  if (normalized.length < MIN_CODE_LENGTH || normalized.length > MAX_CODE_LENGTH) return { ok: false, error: "length" };
  const [code] = await db.select().from(accessCodes).where(and(eq(accessCodes.id, id), eq(accessCodes.kind, "collective")));
  if (!code) return { ok: false, error: "notFound" };
  if (code.codeHash && (await matchesHash(normalized, code.codeHash))) {
    await db.update(accessCodes).set({ codeCipher: encryptCode(value) }).where(eq(accessCodes.id, id));
    return { ok: true, changed: false };
  }
  if (await isTaken(db, normalized, id)) return { ok: false, error: "duplicate" };
  await db.update(accessCodes).set({ codeHash: await hashCode(value), codeCipher: encryptCode(value) }).where(eq(accessCodes.id, id));
  return { ok: true, changed: true };
}

/** Shows a code whose encrypted copy is unreadable: accepted only if it is the saved code. */
export async function revealCollectiveCode(db: NocesDb, id: string, raw: string) {
  const [code] = await db.select({ hash: accessCodes.codeHash }).from(accessCodes).where(and(eq(accessCodes.id, id), eq(accessCodes.kind, "collective")));
  if (!code?.hash || !(await matchesHash(normalizeCode(raw), code.hash))) return false;
  await db.update(accessCodes).set({ codeCipher: encryptCode(raw.trim()) }).where(eq(accessCodes.id, id));
  return true;
}

/** Collective codes, newest first, with the number of names given after each. */
export async function listCollectiveCodes(db: NocesDb) {
  const entries = db
    .select({ codeId: accessCodeEntries.codeId, n: count().as("n") })
    .from(accessCodeEntries)
    .groupBy(accessCodeEntries.codeId)
    .as("entries");
  return db
    .select({ code: accessCodes, names: sql<number>`coalesce(${entries.n}, 0)`.mapWith(Number) })
    .from(accessCodes)
    .leftJoin(entries, eq(entries.codeId, accessCodes.id))
    .where(eq(accessCodes.kind, "collective"))
    .orderBy(desc(accessCodes.createdAt));
}

export async function codesSummary(db: NocesDb) {
  const [row] = await db
    .select({ total: count(), active: count(sql`case when ${accessCodes.active} then 1 end`), uses: sum(accessCodes.useCount).mapWith(Number) })
    .from(accessCodes)
    .where(eq(accessCodes.kind, "collective"));
  const [entries] = await db.select({ n: count() }).from(accessCodeEntries);
  return { total: row?.total ?? 0, active: row?.active ?? 0, uses: row?.uses ?? 0, entries: entries?.n ?? 0 };
}
