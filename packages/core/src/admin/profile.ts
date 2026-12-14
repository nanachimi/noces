import { verify } from "@node-rs/argon2";
import { eq } from "drizzle-orm";
import type { NocesDb } from "../db/client";
import { adminUsers } from "../db/schema";
import { ADMIN_PASSWORD_MIN, hashPassword } from "./auth";

/** Two initials at most: "Camille Dupont" → "CD", "Camille" → "C". */
export function initials(name: string) {
  return name
    .trim()
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]!.toLocaleUpperCase())
    .join("");
}

/** First word of the name, shown in the account menu. */
export const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

export function cleanAdminName(value: unknown) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 80);
  return cleaned === "" ? null : cleaned;
}

export type PasswordChange = { ok: true } | { ok: false; error: "current" | "short" | "different" | "same" };

export async function changeAdminPassword(db: NocesDb, adminId: string, input: { current: string; next: string; confirm: string }): Promise<PasswordChange> {
  const [user] = await db.select({ hash: adminUsers.passwordHash }).from(adminUsers).where(eq(adminUsers.id, adminId));
  let valid = false;
  try {
    valid = !!user && (await verify(user.hash, input.current));
  } catch {
    valid = false;
  }
  if (!valid) return { ok: false, error: "current" };
  if (input.next.length < ADMIN_PASSWORD_MIN) return { ok: false, error: "short" };
  if (input.next !== input.confirm) return { ok: false, error: "different" };
  if (input.next === input.current) return { ok: false, error: "same" };
  await db.update(adminUsers).set({ passwordHash: await hashPassword(input.next) }).where(eq(adminUsers.id, adminId));
  return { ok: true };
}
