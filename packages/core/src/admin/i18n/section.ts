import type { UiLocale } from "../../config/schema";

/*
 * Back-office texts: one section per file and per package, the same keys in every language
 * (enforced by the type and the tests). Variables are written "{name}" and filled by
 * `t(key, { name })`; no ICU: plurals are written "photo(s)" like the rest of the back-office.
 */

export type AdminSection = Record<UiLocale, Record<string, string>>;

export function adminSection<const F extends Record<string, string>>(fr: F, de: { [K in keyof F]: string }, en: { [K in keyof F]: string }) {
  return { fr, de, en } satisfies AdminSection;
}

export type Vars = Record<string, string | number>;

export function fill(template: string, vars?: Vars) {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in vars ? String(vars[name]) : match));
}
