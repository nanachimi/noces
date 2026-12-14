"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { localePath } from "../i18n/pathnames";
import { isWeddingLocale, routing } from "../i18n/routing";
import { PENDING_COOKIE, SESSION_COOKIE } from "./session";

/** Sign out: the session cookie is removed, back to the access screen. */
export async function signOut(formData: FormData) {
  const raw = formData.get("locale");
  const locale = isWeddingLocale(raw) ? raw : routing.defaultLocale;
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(PENDING_COOKIE);
  redirect(localePath(locale, "/access"));
}
