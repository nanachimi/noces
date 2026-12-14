import { jwtVerify, SignJWT } from "jose";

/*
 * Guest session: an HS256 JWT signed with SESSION_SECRET, in an httpOnly cookie. No Node import:
 * used by proxy.ts as well as by pages and actions. The issuer is the wedding id, so a token of
 * one wedding is never accepted by another; the level must still exist in the configuration.
 */

export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
/** Two-step entry: code checked, first and last name still to give (15 minutes). */
export const PENDING_MAX_AGE_SECONDS = 15 * 60;

export type Session = { codeId: string; level: string };
type Audience = "guest" | "pending";
export type SessionContext = { weddingId: string; levels: readonly string[] };

const key = () => {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET is missing or shorter than 32 characters");
  return new TextEncoder().encode(secret);
};

async function sign({ codeId, level }: Session, ctx: SessionContext, audience: Audience, maxAge: number, now: Date) {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({ codeId, level })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuer(`noces:${ctx.weddingId}`)
    .setAudience(audience)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + maxAge)
    .sign(key());
}

async function read(token: string | undefined, ctx: SessionContext, audience: Audience, now: Date): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], issuer: `noces:${ctx.weddingId}`, audience, currentDate: now });
    // Fails closed: a level removed from the configuration opens nothing.
    if (typeof payload.codeId !== "string" || typeof payload.level !== "string" || !ctx.levels.includes(payload.level)) return null;
    return { codeId: payload.codeId, level: payload.level };
  } catch {
    return null;
  }
}

export const createSessionToken = (session: Session, ctx: SessionContext, now = new Date()) => sign(session, ctx, "guest", SESSION_MAX_AGE_SECONDS, now);
export const verifySessionToken = (token: string | undefined, ctx: SessionContext, now = new Date()) => read(token, ctx, "guest", now);
export const createPendingToken = (session: Session, ctx: SessionContext, now = new Date()) => sign(session, ctx, "pending", PENDING_MAX_AGE_SECONDS, now);
export const verifyPendingToken = (token: string | undefined, ctx: SessionContext, now = new Date()) => read(token, ctx, "pending", now);
