/*
 * Translated addresses, as pure functions of a table "internal path → address per language".
 * No import: usable in the browser (language links) as well as on the server and in proxy.ts.
 */

/** Internal path (folder under app/[locale]/, in English) → address shown, the same or one per language. */
export type PathTable = Readonly<Record<string, string | Readonly<Record<string, string>>>>;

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

/** A path matches a template of the table ("/i/abc" matches "/i/[token]"). */
export const matchesPath = (template: string, path: string) => matchTemplate(template, path) !== null;

const fill = (template: string, params: Params) => template.replace(/\[([^\]]+)\]/g, (_, key: string) => params[key] ?? "");
const localized = (entry: string | Readonly<Record<string, string>>, locale: string) => (typeof entry === "string" ? entry : (entry[locale] ?? Object.values(entry)[0]!));

/** Address shown for an internal path, without the language prefix ("/access" → "/zugang" in German). */
export function localizedPathnameIn(table: PathTable, locale: string, internal: string): string {
  const [path, rest] = splitSuffix(internal);
  for (const [template, entry] of Object.entries(table)) {
    const match = matchTemplate(template, path);
    if (match) return fill(localized(entry, locale), match) + rest;
  }
  return internal;
}

/** Internal path of a shown address without prefix ("/zugang" → "/access"), else unchanged. */
export function internalPathnameIn(table: PathTable, locale: string, external: string): string {
  const [path, rest] = splitSuffix(external);
  for (const [template, entry] of Object.entries(table)) {
    const match = matchTemplate(localized(entry, locale), path);
    if (match) return fill(template, match) + rest;
  }
  return external;
}

/** Full address with the language prefix ("/de/zugang?next=%2Fde"). */
export function localePathIn(table: PathTable, locale: string, internal: string) {
  const path = localizedPathnameIn(table, locale, internal);
  if (path === "/") return `/${locale}`;
  if (path.startsWith("/?") || path.startsWith("/#")) return `/${locale}${path.slice(1)}`;
  return `/${locale}${path}`;
}

/**
 * The same page in another language, from a full address ("/de/programm" → "/fr/programme").
 * Query and anchor are dropped: they may be specific to the language.
 */
export function switchLocalePath(table: PathTable, from: string, to: string, pathname: string) {
  const rest = pathname.replace(new RegExp(`^/${from}(?=/|$)`), "") || "/";
  return localePathIn(table, to, internalPathnameIn(table, from, rest));
}
