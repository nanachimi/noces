"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { localePath } from "../i18n/pathnames";
import { actionLocale, PENDING_COOKIE, SESSION_COOKIE } from "./session";

/** Sign out: the session cookie is removed, back to the access screen. */
export async function signOut(formData: FormData) {
  const locale = await actionLocale(formData.get("locale"));
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
  jar.delete(PENDING_COOKIE);
  redirect(localePath(locale, "/access"));
}
