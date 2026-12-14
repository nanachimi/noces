import "server-only";
import { wedding } from "@noces/wedding";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { cookieName, cookieSecure } from "../access/cookies";
import { SESSION_MAX_AGE_SECONDS, type Session, type SessionContext, createSessionToken, verifySessionToken } from "../access/session";
import { type Celebration, celebrationsFor } from "../config";
import { getDb } from "../db/client";
import { accessCodes } from "../db/schema";
import { localePath } from "../i18n/pathnames";

/*
 * The guest's session on the server (pages, Server Actions, routes). proxy.ts has already refused
 * any request without a session; these helpers check again (defence in depth) and decide what the
 * session may see. Visibility is always decided here, never by hiding things in the browser.
 */

export const sessionContext: SessionContext = { weddingId: wedding.id, levels: wedding.accessLevels.map((l) => l.id) };
export const SESSION_COOKIE = cookieName(wedding.id, "session");
export const PENDING_COOKIE = cookieName(wedding.id, "pending");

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
  const session = await verifySessionToken(token, sessionContext);
  if (!session || !UUID.test(session.codeId)) return null;
  try {
    const [code] = await getDb()
      .select({ kind: accessCodes.kind, level: accessCodes.level, actions: accessCodes.actions, active: accessCodes.active })
      .from(accessCodes)
      .where(eq(accessCodes.id, session.codeId))
      .limit(1);
    if (!code || !code.active || !sessionContext.levels.includes(code.level)) return null;
    return { codeId: session.codeId, level: code.level, kind: code.kind, actions: code.actions, celebrations: celebrationsFor(wedding, code.level) };
  } catch (error) {
    // Database unavailable: the site stays readable at the token's level, without any action.
    console.error("[noces] access code unreadable", error instanceof Error ? error.message : error);
    return { ...session, kind: "collective", actions: [], celebrations: celebrationsFor(wedding, session.level) };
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
  const jar = await cookies();
  jar.delete(PENDING_COOKIE);
  jar.set(SESSION_COOKIE, await createSessionToken(session, sessionContext), {
    httpOnly: true,
    secure: cookieSecure(),
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}
