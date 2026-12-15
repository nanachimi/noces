import { createHmac, timingSafeEqual } from "node:crypto";
import { sessionSecret } from "../access/secret";

/*
 * Request headers set by proxy.ts for pages, actions and routes: the wedding it found at the
 * address, that address, and a signature of both by SESSION_SECRET. proxy.ts always replaces them,
 * so a browser cannot choose them; it accepts them only when signed: Next.js itself re-enters the
 * proxy from its own address (after a Server Action redirect, it renders the next page with the
 * same headers), and the wedding must stay the one of the address the browser used.
 */
export const WEDDING_HEADER = "x-noces-wedding";
export const HOST_HEADER = "x-noces-host";
export const SIGNATURE_HEADER = "x-noces-signature";

const sign = (slug: string, host: string) => createHmac("sha256", sessionSecret()).update(`noces-forwarded:${slug}\n${host}`).digest("base64url");

/** The headers that carry a wedding and its address to what follows. */
export function forwardedHeaders(headers: Headers, slug: string, host: string) {
  const forwarded = new Headers(headers);
  forwarded.set(WEDDING_HEADER, slug);
  forwarded.set(HOST_HEADER, host);
  forwarded.set(SIGNATURE_HEADER, sign(slug, host));
  return forwarded;
}

/** The wedding and address set by proxy.ts earlier in this request, when signed; else null. */
export function signedForward(headers: Headers): { slug: string; host: string } | null {
  const slug = headers.get(WEDDING_HEADER);
  const host = headers.get(HOST_HEADER);
  const signature = headers.get(SIGNATURE_HEADER);
  if (!slug || !host || !signature) return null;
  const expected = Buffer.from(sign(slug, host));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given) ? { slug, host } : null;
}
