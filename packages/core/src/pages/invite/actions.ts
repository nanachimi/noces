"use server";

import { redirect } from "next/navigation";
import { findPersonalLink, LINK_TOKEN_PATTERN, recordLinkUse } from "../../access/links";
import { localePath } from "../../i18n/pathnames";
import { actionLocale, currentSite, sessionContext, setSessionCookie, weddingDb } from "../../next/session";

/**
 * "Open the invitation": the link is checked again, its use counted, the session opened at its
 * level, then the home page. Only this button opens a session: a link preview (messaging apps
 * fetch the page) changes nothing.
 */
export async function openInvitation(form: FormData) {
  const locale = await actionLocale(form.get("locale"));
  const site = await currentSite();
  const token = String(form.get("token") ?? "");
  if (!LINK_TOKEN_PATTERN.test(token)) redirect(localePath(locale, "/access"));
  const link = await weddingDb((db) => findPersonalLink(db, token));
  if (!link || !sessionContext(site).levels.includes(link.level)) redirect(localePath(locale, `/i/${token}`));
  await weddingDb((db) => recordLinkUse(db, link.id));
  await setSessionCookie({ codeId: link.id, level: link.level });
  redirect(localePath(locale, "/"));
}
