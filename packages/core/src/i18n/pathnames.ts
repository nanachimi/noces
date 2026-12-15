import { modules } from "@noces/app";
import type { UiLocale } from "../config/schema";
import { internalPathnameIn, localePathIn, localizedPathnameIn, matchesPath, type PathTable } from "./paths";

/*
 * Addresses of the pages, per language: internal path (folder under app/[locale]/, in English)
 * → address shown in each language. Core lists its own pages; each module of the app adds its own
 * (`module.pathnames`), so links, redirects and the language switcher always agree.
 */
export const CORE_PATHNAMES = {
  "/": "/",
  "/access": { fr: "/acces", de: "/zugang", en: "/access" },
  "/legal-notice": { fr: "/mentions-legales", de: "/impressum", en: "/legal-notice" },
  "/privacy": { fr: "/confidentialite", de: "/datenschutz", en: "/privacy" },
  /** Page of a personal link (token in the address). */
  "/i/[token]": "/i/[token]",
} as const satisfies Record<string, string | Record<UiLocale, string>>;

export type InternalPathname = keyof typeof CORE_PATHNAMES;

/** Pages served without a session (templates: "[token]" stands for any segment). */
export const PUBLIC_PATHNAMES: readonly InternalPathname[] = ["/access", "/legal-notice", "/privacy", "/i/[token]"];

/** An internal path is served without a session. */
export const isPublicPathname = (internal: string) => PUBLIC_PATHNAMES.some((template) => matchesPath(template, internal));

/** Core's addresses followed by those of the modules; a page declared twice stops the start. */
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

/** Every page of the platform: core and the app's modules. */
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
