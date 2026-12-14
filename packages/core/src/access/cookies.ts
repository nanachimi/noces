/*
 * Cookie names are prefixed with the wedding id, so two Noces weddings never mix sessions on the
 * same host (e.g. localhost during development).
 */
export type CookieKind = "session" | "pending" | "admin" | "locale";

export const cookieName = (weddingId: string, kind: CookieKind) => `${weddingId}_${kind}`;

/**
 * `Secure` attribute. Fails closed: every production build sets Secure cookies. Only exception:
 * `NOCES_ALLOW_INSECURE_COOKIE=1`, for the end-to-end test server (a production build served on
 * http://localhost, where WebKit refuses Secure cookies). Ignored on Vercel.
 */
export function cookieSecure(env: Record<string, string | undefined> = process.env) {
  if (env.VERCEL) return true;
  if (env.NODE_ENV !== "production") return false;
  return env.NOCES_ALLOW_INSECURE_COOKIE !== "1";
}
