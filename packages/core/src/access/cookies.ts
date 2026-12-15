/*
 * Cookies are set for the wedding's own address (no Domain attribute): a wedding never receives
 * another's. Their tokens also name the wedding they were issued for (session.ts, admin/token.ts).
 */
export type CookieKind = "session" | "pending" | "admin" | "locale";

export const cookieName = (kind: CookieKind) => `noces_${kind}`;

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
