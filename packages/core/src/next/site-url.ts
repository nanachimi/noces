import "server-only";
import { headers } from "next/headers";

/**
 * Public address of the site, for links sent outside it (personal links in a message):
 * NOCES_SITE_URL when set (production), else the address the request came to (the back-office is
 * opened on the site itself).
 */
export async function siteOrigin(env: Record<string, string | undefined> = process.env) {
  const configured = env.NOCES_SITE_URL?.trim();
  if (configured) return new URL(configured).origin;
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost";
  const proto = list.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? (host.startsWith("localhost") || host.startsWith("127.") ? "http" : "https");
  return `${proto}://${host}`;
}
