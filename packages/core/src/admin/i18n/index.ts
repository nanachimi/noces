import { modules } from "@noces/app";
import { UI_LOCALES, type UiLocale } from "../../config/schema";
import { INTL_LOCALE } from "../../i18n/locales";
import { codes } from "./codes";
import { common } from "./common";
import { design } from "./design";
import { journal } from "./journal";
import { type AdminSection, fill, type Vars } from "./section";

export { adminSection, type AdminSection, fill, type Vars } from "./section";

/** Core sections; modules add theirs (module.admin.sections). */
export const CORE_SECTIONS: AdminSection[] = [common, codes, journal, design];

export { isAdminLocale } from "./locale";

export function buildDictionary(sections: AdminSection[]): Record<UiLocale, Record<string, string>> {
  return Object.fromEntries(UI_LOCALES.map((locale) => [locale, Object.assign({}, ...sections.map((s) => s[locale]))])) as Record<UiLocale, Record<string, string>>;
}

const DICTIONARY = buildDictionary([...CORE_SECTIONS, ...modules.flatMap((m) => m.admin?.sections ?? [])]);

export type AdminT = (key: string, vars?: Vars) => string;

/** Texts, dates and amounts of the back-office in one language (the account's). */
export function adminTranslator(locale: UiLocale, timeZone: string) {
  const dateTime = new Intl.DateTimeFormat(INTL_LOCALE[locale], { dateStyle: "medium", timeStyle: "short", timeZone });
  const t: AdminT = (key, vars) => fill(DICTIONARY[locale][key] ?? DICTIONARY.en[key] ?? key, vars);
  return {
    locale,
    t,
    date: (date: Date | null | undefined) => (date ? dateTime.format(date) : "—"),
    euros: (cents: number) =>
      new Intl.NumberFormat(INTL_LOCALE[locale], { style: "currency", currency: "EUR", maximumFractionDigits: cents % 100 === 0 ? 0 : 2 }).format(cents / 100),
    /** A text of the configuration in the account's language, else the wedding's default. */
    pick: (text: Record<string, string>) => text[locale] ?? Object.values(text)[0] ?? "",
  };
}

export type AdminI18n = ReturnType<typeof adminTranslator>;
