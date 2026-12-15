import { modules as registry } from "@noces/app";
import { getDb } from "../db/client";
import { hostSettings, weddingSlugOfHost } from "./hosts";
import { loadSite, type Site } from "./site";

/*
 * Host → wedding, for proxy.ts and the server. Weddings are kept a few seconds per server instance
 * (`TTL_MS`): a change made in the back-office is seen everywhere within that time.
 */

const TTL_MS = 10_000;
const MAX_ENTRIES = 1_000;
const cache = new Map<string, { site: Promise<Site | null>; expires: number }>();

/** The wedding served at `host` (validated configuration and modules), or null. */
export function resolveSite(host: string | null | undefined, now = Date.now()): Promise<Site | null> {
  const slug = weddingSlugOfHost(host, hostSettings());
  return slug ? siteBySlug(slug, now) : Promise.resolve(null);
}

/** The wedding at the address `slug`, or null. */
export function siteBySlug(slug: string, now = Date.now()): Promise<Site | null> {
  const hit = cache.get(slug);
  if (hit && hit.expires > now) return hit.site;
  if (cache.size >= MAX_ENTRIES) cache.clear();
  const site = loadSite(getDb(), slug, registry);
  cache.set(slug, { site, expires: now + TTL_MS });
  // A failed read is not kept: the next request tries again.
  site.catch(() => cache.delete(slug));
  return site;
}

/** Forgets a wedding at once on this instance (after a change of its configuration). */
export function forgetSite(slug: string) {
  cache.delete(slug);
}
