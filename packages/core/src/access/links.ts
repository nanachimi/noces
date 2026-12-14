import { createHash, createHmac, randomUUID } from "node:crypto";
import { and, eq, gt, isNull, or, sql } from "drizzle-orm";
import type { NocesDb } from "../db/client";
import { accessCodes } from "../db/schema";
import { sessionSecret } from "./secret";

/*
 * Personal links: an access code of kind "personal" with no code to type. Its token is an
 * HMAC-SHA256 of the code id by SESSION_SECRET (domain "noces-link"), cut to 128 bits, in base64url
 * (22 characters): deterministic, so the back-office shows the link again without storing it; only
 * its SHA-256 is in the database, to find the code. Revoking a link = deactivating its code (its
 * sessions end on the next request); a new link = a new code. Changing SESSION_SECRET invalidates
 * every link, like every session. Modules create them (e.g. one per invited household).
 */

export const LINK_TOKEN_PATTERN = /^[A-Za-z0-9_-]{22}$/;

export function linkToken(codeId: string) {
  return createHmac("sha256", sessionSecret()).update(`noces-link:${codeId}`).digest().subarray(0, 16).toString("base64url");
}

export const linkTokenHash = (token: string) => createHash("sha256").update(token).digest("hex");

/** Internal path of a link's page, to give to `localePath(locale, …)`. */
export const linkPath = (codeId: string) => `/i/${linkToken(codeId)}`;

export type PersonalLinkInput = {
  /** Shown on the link's page and in the back-office: who the link is for ("Famille Martin"). */
  label: string;
  level: string;
  /** Actions declared by modules (e.g. "rsvp"). */
  actions?: string[];
};

/** A new personal link; returns its code id (the token derives from it). */
export async function createPersonalLink(db: NocesDb, input: PersonalLinkInput) {
  const id = randomUUID();
  await db.insert(accessCodes).values({
    id,
    kind: "personal",
    tokenHash: linkTokenHash(linkToken(id)),
    label: input.label,
    level: input.level,
    actions: input.actions ?? [],
  });
  return id;
}

/** The usable personal link of a token (active, not expired), without changing anything. */
export async function findPersonalLink(db: NocesDb, token: string, now = new Date()) {
  if (!LINK_TOKEN_PATTERN.test(token)) return null;
  const [code] = await db
    .select({ id: accessCodes.id, label: accessCodes.label, level: accessCodes.level, actions: accessCodes.actions })
    .from(accessCodes)
    .where(
      and(
        eq(accessCodes.tokenHash, linkTokenHash(token)),
        eq(accessCodes.kind, "personal"),
        eq(accessCodes.active, true),
        or(isNull(accessCodes.expiresAt), gt(accessCodes.expiresAt, now)),
      ),
    )
    .limit(1);
  return code ?? null;
}

/** A link was opened: use count, first and last use. */
export async function recordLinkUse(db: NocesDb, codeId: string, now = new Date()) {
  await db
    .update(accessCodes)
    .set({
      useCount: sql`${accessCodes.useCount} + 1`,
      firstUsedAt: sql`coalesce(${accessCodes.firstUsedAt}, ${now.toISOString()}::timestamptz)`,
      lastUsedAt: now,
    })
    .where(eq(accessCodes.id, codeId));
}
