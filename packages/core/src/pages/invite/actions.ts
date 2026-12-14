"use server";

import { redirect } from "next/navigation";
import { findPersonalLink, LINK_TOKEN_PATTERN, recordLinkUse } from "../../access/links";
import { getDb } from "../../db/client";
import { localePath } from "../../i18n/pathnames";
import { isWeddingLocale, routing } from "../../i18n/routing";
import { sessionContext, setSessionCookie } from "../../next/session";

/**
 * "Open the invitation": the link is checked again, its use counted, the session opened at its
 * level, then the home page. Only this button opens a session: a link preview (messaging apps
 * fetch the page) changes nothing.
 */
export async function openInvitation(form: FormData) {
  const raw = form.get("locale");
  const locale = isWeddingLocale(raw) ? raw : routing.defaultLocale;
  const token = String(form.get("token") ?? "");
  if (!LINK_TOKEN_PATTERN.test(token)) redirect(localePath(locale, "/access"));
  const link = await findPersonalLink(getDb(), token);
  if (!link || !sessionContext.levels.includes(link.level)) redirect(localePath(locale, `/i/${token}`));
  await recordLinkUse(getDb(), link.id);
  await setSessionCookie({ codeId: link.id, level: link.level });
  redirect(localePath(locale, "/"));
}
