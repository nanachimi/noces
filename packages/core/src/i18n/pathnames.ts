import { modules } from "@noces/wedding";
import type { UiLocale } from "../config/schema";
import { internalPathnameIn, localePathIn, localizedPathnameIn, type PathTable } from "./paths";

/*
 * Addresses of the pages, per language: internal path (folder under app/[locale]/, in English)
 * → address shown in each language. Core lists its own pages; each module adds its own
 * (`module.pathnames`), so links, redirects and the language switcher always agree.
 */
export const CORE_PATHNAMES = {
  "/": "/",
  "/access": { fr: "/acces", de: "/zugang", en: "/access" },
  "/legal-notice": { fr: "/mentions-legales", de: "/impressum", en: "/legal-notice" },
  "/privacy": { fr: "/confidentialite", de: "/datenschutz", en: "/privacy" },
} as const satisfies Record<string, string | Record<UiLocale, string>>;

export type InternalPathname = keyof typeof CORE_PATHNAMES;

/** Pages served without a session. */
export const PUBLIC_PATHNAMES: readonly InternalPathname[] = ["/access", "/legal-notice", "/privacy"];

/** Core's addresses followed by those of the wedding's modules; a page declared twice stops the start. */
export function mergePathnames(core: PathTable, extra: readonly PathTable[]): PathTable {
  const merged: Record<string, PathTable[string]> = { ...core };
  for (const table of extra) {
    for (const [path, entry] of Object.entries(table)) {
      if (path in merged) throw new Error(`[noces] the page "${path}" is declared twice`);
      merged[path] = entry;
    }
  }
  return merged;
}

/** Every page of the wedding: core and modules. */
export const PATHNAMES: PathTable = mergePathnames(
  CORE_PATHNAMES,
  modules.flatMap((m) => (m.pathnames ? [m.pathnames] : [])),
);

/** Address shown for an internal path, without the language prefix ("/access" → "/zugang" in German). */
export const localizedPathname = (locale: string, internal: string) => localizedPathnameIn(PATHNAMES, locale, internal);

/** Internal path of a shown address without prefix ("/zugang" → "/access"), else unchanged. */
export const internalPathname = (locale: string, external: string) => internalPathnameIn(PATHNAMES, locale, external);

/** Full address with the language prefix ("/de/zugang?next=%2Fde"). */
export const localePath = (locale: string, internal: string) => localePathIn(PATHNAMES, locale, internal);
