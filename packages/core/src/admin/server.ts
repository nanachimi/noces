import "server-only";
import { wedding } from "@noces/wedding";
import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { cookieName, cookieSecure } from "../access/cookies";
import { UI_LOCALES, type UiLocale } from "../config/schema";
import { getDb } from "../db/client";
import { adminAuditLog, adminUsers } from "../db/schema";
import { adminTranslator, isAdminLocale } from "./i18n";
import { ADMIN_MAX_AGE_SECONDS, createAdminToken, verifyAdminToken } from "./token";

/*
 * Back-office on the server. proxy.ts already refused /admin without a valid token; every page
 * and Server Action calls requireAdmin again (account read again: a disabled account loses access
 * on the next request) and records its changes with `audit`.
 */

export type Admin = { id: string; email: string; name: string; locale: UiLocale };

export const ADMIN_COOKIE = cookieName(wedding.id, "admin");
export const ADMIN_LOGIN_PATH = "/admin/login";

export const getAdmin = cache(async (): Promise<Admin | null> => {
  await connection();
  const id = await verifyAdminToken((await cookies()).get(ADMIN_COOKIE)?.value, wedding.id);
  if (!id) return null;
  const [user] = await getDb()
    .select({ id: adminUsers.id, email: adminUsers.email, name: adminUsers.name, locale: adminUsers.locale, active: adminUsers.active })
    .from(adminUsers)
    .where(eq(adminUsers.id, id))
    .limit(1);
  if (!user?.active) return null;
  return { id: user.id, email: user.email, name: user.name, locale: isAdminLocale(user.locale) ? user.locale : "en" };
});

export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect(ADMIN_LOGIN_PATH);
  return admin;
}

/** The signed-in account and its texts, in the language of its profile. */
export async function getAdminI18n() {
  const admin = await requireAdmin();
  return { admin, ...adminTranslator(admin.locale, wedding.timeZone) };
}

/** Language of the login page (no account yet): `?lang=`, else the browser's first known language, else the wedding's. */
export async function loginLocale(requested: unknown): Promise<UiLocale> {
  if (isAdminLocale(requested)) return requested;
  const accept = ((await headers()).get("accept-language") ?? "").toLowerCase();
  const ranked = UI_LOCALES.map((locale) => ({ locale, at: accept.search(new RegExp(`\\b${locale}\\b`)) }))
    .filter((entry) => entry.at !== -1)
    .sort((a, b) => a.at - b.at);
  return ranked[0]?.locale ?? wedding.locales.default;
}

/** Tab title of a back-office page in the account's language. */
export async function adminMetadata(key: string): Promise<Metadata> {
  const admin = await getAdmin();
  return { title: adminTranslator(admin?.locale ?? wedding.locales.default, wedding.timeZone).t(key) };
}

export async function setAdminCookie(adminId: string) {
  (await cookies()).set(ADMIN_COOKIE, await createAdminToken(adminId, wedding.id), {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: "lax",
    path: "/",
    maxAge: ADMIN_MAX_AGE_SECONDS,
  });
}

export async function clearAdminCookie() {
  (await cookies()).delete(ADMIN_COOKIE);
}

export type AuditEntry = {
  /** Key of the text `journal.action.<action>` in the back-office dictionary. */
  action: string;
  targetType?: string;
  targetId?: string;
  /** Values of the text; never a password, a code or a token. */
  params?: Record<string, string | number>;
};

/** Audit log: who, what, when. Shown in the reader's language from `action` and `params`. */
export async function audit(admin: Pick<Admin, "id" | "email">, entry: AuditEntry) {
  await getDb().insert(adminAuditLog).values({ adminId: admin.id, adminEmail: admin.email, action: entry.action, targetType: entry.targetType, targetId: entry.targetId, params: entry.params ?? {} });
}
