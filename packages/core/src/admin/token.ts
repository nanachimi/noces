import { jwtVerify, SignJWT } from "jose";

/*
 * Back-office session: HS256 JWT signed with SESSION_SECRET, audience "admin" (never accepted as a
 * guest session, nor the reverse), issuer = the wedding, 12 hours. No Node import: checked by
 * proxy.ts, then by requireAdmin (account read again).
 */

export const ADMIN_MAX_AGE_SECONDS = 12 * 60 * 60;

const key = () => {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET is missing or shorter than 32 characters");
  return new TextEncoder().encode(secret);
};

export async function createAdminToken(adminId: string, weddingId: string, now = new Date()) {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(adminId)
    .setIssuer(`noces:${weddingId}`)
    .setAudience("admin")
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + ADMIN_MAX_AGE_SECONDS)
    .sign(key());
}

/** The admin id when the token is valid, else null (missing secret included). */
export async function verifyAdminToken(token: string | undefined, weddingId: string, now = new Date()): Promise<string | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"], issuer: `noces:${weddingId}`, audience: "admin", currentDate: now });
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}
