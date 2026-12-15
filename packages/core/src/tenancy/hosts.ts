import { idSchema } from "../config/schema";

/*
 * Which wedding an address serves, as a pure function (proxy.ts, pages, scripts, tests):
 * <slug>.<root domain> is the wedding <slug>; the root domain itself is the platform, or one
 * wedding when the platform serves only one (`NOCES_DEFAULT_WEDDING`, self-hosting, development).
 * Custom domains come later.
 */

/** Addresses kept for the platform: never a wedding. */
export const RESERVED_SLUGS = ["www", "app", "admin", "api", "mail", "static", "assets", "noces", "imported"] as const;

export type HostSettings = {
  /** Domain of the platform, e.g. "noces.example" or "localhost" (NOCES_ROOT_DOMAIN). */
  rootDomain: string;
  /** Wedding served on the root domain itself (NOCES_DEFAULT_WEDDING). */
  defaultWedding?: string | null;
};

/** A valid address for a new wedding: lowercase letters, digits and hyphens, not reserved. */
export function isWeddingSlug(value: unknown): value is string {
  return idSchema.safeParse(value).success && !(RESERVED_SLUGS as readonly string[]).includes(value as string) && !String(value).endsWith("-");
}

/** Host name without port, lowercase, without a final dot. */
export function hostname(host: string | null | undefined): string {
  if (!host) return "";
  const value = host.trim().toLowerCase();
  const name = value.startsWith("[") ? value.slice(0, value.indexOf("]") + 1) : value.replace(/:\d+$/, "");
  return name.replace(/\.$/, "");
}

/** Slug of the wedding served at `host`, or null (platform address, unknown domain). */
export function weddingSlugOfHost(host: string | null | undefined, settings: HostSettings): string | null {
  const name = hostname(host);
  const root = hostname(settings.rootDomain);
  if (!name || !root) return null;
  if (name === root) return settings.defaultWedding || null;
  if (!name.endsWith(`.${root}`)) return null;
  const label = name.slice(0, -root.length - 1);
  return isWeddingSlug(label) ? label : null;
}

/** Host settings from the environment (NOCES_ROOT_DOMAIN, NOCES_DEFAULT_WEDDING). */
export function hostSettings(env: Record<string, string | undefined> = process.env): HostSettings {
  return { rootDomain: env.NOCES_ROOT_DOMAIN?.trim() || "localhost", defaultWedding: env.NOCES_DEFAULT_WEDDING?.trim() || null };
}
