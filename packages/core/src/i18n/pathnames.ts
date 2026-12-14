import type { UiLocale } from "../config/schema";

/*
 * Addresses of the pages, per language: internal path (folder under app/[locale]/, in English)
 * → address shown in each language. Every first-party page of Noces is listed here, so links,
 * redirects and the language switcher always agree. No dependency: read by proxy.ts too.
 */
export const PATHNAMES = {
  "/": "/",
  "/access": { fr: "/acces", de: "/zugang", en: "/access" },
  "/legal-notice": { fr: "/mentions-legales", de: "/impressum", en: "/legal-notice" },
  "/privacy": { fr: "/confidentialite", de: "/datenschutz", en: "/privacy" },
} as const satisfies Record<string, string | Record<UiLocale, string>>;

export type InternalPathname = keyof typeof PATHNAMES;

/** Pages served without a session. */
export const PUBLIC_PATHNAMES: readonly InternalPathname[] = ["/access", "/legal-notice", "/privacy"];

type Params = Record<string, string>;

function splitSuffix(value: string): [string, string] {
  const index = value.search(/[?#]/);
  return index === -1 ? [value, ""] : [value.slice(0, index), value.slice(index)];
}

function matchTemplate(template: string, path: string): Params | null {
  const clean = path.replace(/\/+$/, "") || "/";
  if (template === "/") return clean === "/" ? {} : null;
  const a = template.split("/");
  const b = clean.split("/");
  if (a.length !== b.length) return null;
  const params: Params = {};
  for (let i = 0; i < a.length; i++) {
    const dynamic = /^\[(.+)\]$/.exec(a[i]!);
    if (dynamic) params[dynamic[1]!] = b[i]!;
    else if (a[i] !== b[i]) return null;
  }
  return params;
}

const fill = (template: string, params: Params) => template.replace(/\[([^\]]+)\]/g, (_, key: string) => params[key] ?? "");
const localized = (entry: string | Record<string, string>, locale: string) => (typeof entry === "string" ? entry : (entry[locale] ?? Object.values(entry)[0]!));

/** Address shown for an internal path, without the language prefix ("/access" → "/zugang" in German). */
export function localizedPathname(locale: string, internal: string): string {
  const [path, rest] = splitSuffix(internal);
  for (const [template, entry] of Object.entries(PATHNAMES)) {
    const match = matchTemplate(template, path);
    if (match) return fill(localized(entry, locale), match) + rest;
  }
  return internal;
}

/** Internal path of a shown address without prefix ("/zugang" → "/access"), else unchanged. */
export function internalPathname(locale: string, external: string): string {
  const [path, rest] = splitSuffix(external);
  for (const [template, entry] of Object.entries(PATHNAMES)) {
    const match = matchTemplate(localized(entry, locale), path);
    if (match) return fill(template, match) + rest;
  }
  return external;
}

/** Full address with the language prefix ("/de/zugang?next=%2Fde"). */
export function localePath(locale: string, internal: string) {
  const path = localizedPathname(locale, internal);
  if (path === "/") return `/${locale}`;
  if (path.startsWith("/?") || path.startsWith("/#")) return `/${locale}${path.slice(1)}`;
  return `/${locale}${path}`;
}
