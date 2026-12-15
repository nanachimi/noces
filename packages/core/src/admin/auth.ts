import { hash, verify } from "@node-rs/argon2";
import { and, count, eq, gte, lt } from "drizzle-orm";
import type { NocesDb } from "../db/client";
import { adminLoginLog, adminUsers, weddingMembers } from "../db/schema";

/*
 * Back-office sign-in to one wedding: e-mail and password (argon2id) of an account that is a member
 * of the wedding, rate limited (5 failures in 15 minutes per IP, 10 per e-mail), one message
 * whatever the reason (unknown account, wrong password, not a member), same duration in every case.
 */

export const ADMIN_RATE_LIMIT = { perIp: 5, perEmail: 10, windowMs: 15 * 60 * 1000 } as const;
export const ADMIN_PASSWORD_MIN = 12;
const LOG_RETENTION_MS = 90 * 24 * 60 * 60 * 1000;

export const normalizeEmail = (email: string) => email.trim().toLowerCase();
export const hashPassword = (password: string) => hash(password);

let dummyHash: Promise<string> | undefined;

export type AdminLoginResult = { ok: true; adminId: string } | { ok: false; reason: "invalid" | "rate_limited" };

export async function verifyAdminLogin(
  db: NocesDb,
  { email, password, ipHash, weddingId, now = new Date() }: { email: string; password: string; ipHash: string; weddingId: string; now?: Date },
): Promise<AdminLoginResult> {
  const normalized = normalizeEmail(email);
  const since = new Date(now.getTime() - ADMIN_RATE_LIMIT.windowMs);
  const failures = async (where: ReturnType<typeof eq>) =>
    (await db.select({ n: count() }).from(adminLoginLog).where(and(where, eq(adminLoginLog.success, false), gte(adminLoginLog.attemptedAt, since))))[0]?.n ?? 0;
  if ((await failures(eq(adminLoginLog.ipHash, ipHash))) >= ADMIN_RATE_LIMIT.perIp) return { ok: false, reason: "rate_limited" };
  if ((await failures(eq(adminLoginLog.email, normalized))) >= ADMIN_RATE_LIMIT.perEmail) return { ok: false, reason: "rate_limited" };

  const [user] = await db.select({ id: adminUsers.id, passwordHash: adminUsers.passwordHash, active: adminUsers.active }).from(adminUsers).where(eq(adminUsers.email, normalized)).limit(1);
  dummyHash ??= hash("a password that is never used");
  let valid = false;
  try {
    valid = await verify(user?.passwordHash ?? (await dummyHash), password);
  } catch {
    valid = false;
  }
  const member =
    valid && user
      ? (await db.select({ id: weddingMembers.adminId }).from(weddingMembers).where(and(eq(weddingMembers.adminId, user.id), eq(weddingMembers.weddingId, weddingId))).limit(1)).length > 0
      : false;
  const granted = valid && user !== undefined && user.active && member;
  await db.insert(adminLoginLog).values({ ipHash, email: normalized, success: granted, attemptedAt: now });
  await db.delete(adminLoginLog).where(lt(adminLoginLog.attemptedAt, new Date(now.getTime() - LOG_RETENTION_MS)));
  if (!granted || !user) return { ok: false, reason: "invalid" };
  await db.update(adminUsers).set({ lastLoginAt: now }).where(eq(adminUsers.id, user.id));
  return { ok: true, adminId: user.id };
}

/** 20 unambiguous characters (no 0/O nor 1/l), grouped by 5 to be read aloud. */
export function generatePassword(random: (size: number) => Uint8Array) {
  const alphabet = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const chars = [...random(20)].map((b) => alphabet[b % alphabet.length]).join("");
  return chars.match(/.{5}/g)!.join("-");
}
