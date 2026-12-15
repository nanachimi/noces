import "server-only";
import { eq } from "drizzle-orm";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { setRequestLocale } from "next-intl/server";
import { cache } from "react";
import { cookieName, cookieSecure } from "../access/cookies";
import { SESSION_MAX_AGE_SECONDS, type Session, type SessionContext, createSessionToken, verifySessionToken } from "../access/session";
import { type Celebration, celebrationsFor } from "../config";
import { getDb, type NocesDb } from "../db/client";
import { accessCodes } from "../db/schema";
import { withWedding } from "../db/tenant";
import { localePath } from "../i18n/pathnames";
import { siteBySlug } from "../tenancy/resolve";
import { signedForward } from "./forwarded";
import { enabledModule, type Site } from "../tenancy/site";

/*
 * The wedding and the guest's session on the server (pages, Server Actions, routes). proxy.ts has
 * already answered 404 for an unknown address and refused any request without a session; these
 * helpers check again (defence in depth) and decide what the session may see. Visibility is always
 * decided here, never by hiding things in the browser.
 */

export const SESSION_COOKIE = cookieName("session");
export const PENDING_COOKIE = cookieName("pending");

/**
 * The wedding this request is for: the one proxy.ts found at its address (and passed on, whatever
 * the request said); 404 without one.
 */
export const currentSite = cache(async (): Promise<Site> => {
  const forwarded = signedForward(await headers());
  const site = forwarded ? await siteBySlug(forwarded.slug) : null;
  if (!site) notFound();
  return site;
});

/** Runs `fn` with the database bound to this request's wedding (row-level security). */
export async function weddingDb<T>(fn: (db: NocesDb) => Promise<T>): Promise<T> {
  const site = await currentSite();
  return withWedding(getDb(), site.id, fn);
}

/** A page's wedding in a language it offers (else 404); sets the language of the request. */
export async function requireLocale(locale: string): Promise<Site> {
  const site = await currentSite();
  if (!site.wedding.locales.supported.includes(locale as never)) notFound();
  setRequestLocale(locale);
  return site;
}

/** The language sent by a form when the wedding offers it, else the wedding's default. */
export async function actionLocale(raw: unknown): Promise<string> {
  const { wedding } = await currentSite();
  return typeof raw === "string" && wedding.locales.supported.includes(raw as never) ? raw : wedding.locales.default;
}

/** The settings of a module this wedding enabled; 404 when it did not. */
export async function requireModule<S>(name: string): Promise<{ site: Site; settings: S }> {
  const site = await currentSite();
  const enabled = enabledModule<S>(site, name);
  if (!enabled) notFound();
  return { site, settings: enabled.settings };
}

export const sessionContext = (site: Site): SessionContext => ({ weddingId: site.id, levels: site.wedding.accessLevels.map((l) => l.id) });

/** The session completed by its code, read again on every request: a deactivated code closes its sessions. */
export type Access = Session & {
  kind: "collective" | "personal";
  /** Actions the code allows (declared by modules, e.g. "rsvp"). */
  actions: string[];
  /** Celebrations the access level reveals, in chronological order. */
  celebrations: Celebration[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const getAccess = cache(async (): Promise<Access | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  // Rendered per request: the token's expiry is checked against the current time.
  await connection();
  const site = await currentSite();
  const context = sessionContext(site);
  const session = await verifySessionToken(token, context);
  if (!session || !UUID.test(session.codeId)) return null;
  try {
    const [code] = await withWedding(getDb(), site.id, (db) =>
      db
        .select({ kind: accessCodes.kind, level: accessCodes.level, actions: accessCodes.actions, active: accessCodes.active })
        .from(accessCodes)
        .where(eq(accessCodes.id, session.codeId))
        .limit(1),
    );
    if (!code || !code.active || !context.levels.includes(code.level)) return null;
    return { codeId: session.codeId, level: code.level, kind: code.kind, actions: code.actions, celebrations: celebrationsFor(site.wedding, code.level) };
  } catch (error) {
    // Database unavailable: the site stays readable at the token's level, without any action.
    console.error("[noces] access code unreadable", error instanceof Error ? error.message : error);
    return { ...session, kind: "collective", actions: [], celebrations: celebrationsFor(site.wedding, session.level) };
  }
});

/**
 * Marker of an ended session (code deactivated or removed): the token is still validly signed, so
 * proxy.ts would send the access screen back home; with this marker it serves the access screen.
 */
export const ENDED_PARAM = "ended";

/** The session, or the access screen. */
export async function requireAccess(locale: string): Promise<Access> {
  const access = await getAccess();
  if (!access) redirect(localePath(locale, `/access?${ENDED_PARAM}=1`));
  return access;
}

export async function setSessionCookie(session: Session) {
  const site = await currentSite();
  const jar = await cookies();
  jar.delete(PENDING_COOKIE);
  jar.set(SESSION_COOKIE, await createSessionToken(session, sessionContext(site)), {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}
