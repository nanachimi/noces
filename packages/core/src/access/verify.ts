import { and, count, eq, gt, gte, isNotNull, isNull, lt, or, sql } from "drizzle-orm";
import type { NocesDb } from "../db/client";
import { accessCodes, accessLog } from "../db/schema";
import { matchesHash, MAX_CODE_LENGTH, normalizeCode } from "./code";

export const RATE_LIMIT = { maxFailures: 5, windowMs: 15 * 60 * 1000 } as const;

export type VerifyResult = { ok: true; codeId: string; level: string } | { ok: false; reason: "invalid" | "rate_limited" };

/**
 * Checks a typed access code:
 * 1. refuses when the IP has 5 failures or more in the last 15 minutes;
 * 2. compares the code with EVERY usable code (active, not expired, not exhausted), without
 *    stopping at the first match;
 * 3. increments use_count atomically (max_uses holds under concurrency);
 * 4. logs the attempt, then purges attempts older than the retention period stated on the
 *    privacy page.
 * The error never tells an unknown code from an expired, inactive or exhausted one.
 */
export async function verifyAccessCode(
  db: NocesDb,
  { code, ipHash, now = new Date(), retentionDays }: { code: string; ipHash: string; now?: Date; retentionDays: number },
): Promise<VerifyResult> {
  const since = new Date(now.getTime() - RATE_LIMIT.windowMs);
  const [row] = await db
    .select({ failures: count() })
    .from(accessLog)
    .where(and(eq(accessLog.ipHash, ipHash), eq(accessLog.success, false), gte(accessLog.attemptedAt, since)));
  if ((row?.failures ?? 0) >= RATE_LIMIT.maxFailures) return { ok: false, reason: "rate_limited" };

  const normalized = normalizeCode(code);
  let granted: { codeId: string; level: string } | null = null;

  if (normalized.length > 0 && normalized.length <= MAX_CODE_LENGTH) {
    const usable = or(isNull(accessCodes.maxUses), lt(accessCodes.useCount, accessCodes.maxUses));
    const candidates = await db
      .select({ id: accessCodes.id, codeHash: accessCodes.codeHash })
      .from(accessCodes)
      .where(
        and(
          eq(accessCodes.active, true),
          // Personal links have no code to type.
          eq(accessCodes.kind, "collective"),
          isNotNull(accessCodes.codeHash),
          or(isNull(accessCodes.expiresAt), gt(accessCodes.expiresAt, now)),
          usable,
        ),
      );
    const matches = await Promise.all(candidates.map((c) => matchesHash(normalized, c.codeHash ?? "")));
    const match = candidates[matches.indexOf(true)];
    if (match) {
      const [updated] = await db
        .update(accessCodes)
        .set({
          useCount: sql`${accessCodes.useCount} + 1`,
          firstUsedAt: sql`coalesce(${accessCodes.firstUsedAt}, ${now.toISOString()}::timestamptz)`,
          lastUsedAt: now,
        })
        .where(and(eq(accessCodes.id, match.id), usable))
        .returning({ id: accessCodes.id, level: accessCodes.level });
      granted = updated ? { codeId: updated.id, level: updated.level } : null;
    }
  }

  await db.insert(accessLog).values({ ipHash, success: granted !== null, attemptedAt: now });
  await db.delete(accessLog).where(lt(accessLog.attemptedAt, new Date(now.getTime() - retentionDays * 24 * 60 * 60 * 1000)));
  return granted ? { ok: true, ...granted } : { ok: false, reason: "invalid" };
}
