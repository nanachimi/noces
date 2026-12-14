import type { UiLocale } from "../config/schema";
import { INTL_LOCALE } from "./locales";

/*
 * Dates and times of the wedding, formatted by Intl in the reader's language. Dates are civil
 * dates ("2028-06-17") and times are wall-clock times of the wedding ("15:00"): both are formatted
 * in UTC, so no time zone can shift them by a day or an hour. No import but types: usable in the
 * browser too.
 */

const intl = (locale: string) => INTL_LOCALE[locale as UiLocale] ?? locale;
const civilDate = (isoDate: string) => new Date(`${isoDate}T12:00:00Z`);

/** "samedi 17 juin 2028" / "Samstag, 17. Juni 2028" / "Saturday 17 June 2028" */
export function formatLongDate(isoDate: string, locale: string) {
  return new Intl.DateTimeFormat(intl(locale), { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(civilDate(isoDate));
}

/** "17 juin 2028" / "17. Juni 2028" / "17 June 2028" */
export function formatDate(isoDate: string, locale: string) {
  return new Intl.DateTimeFormat(intl(locale), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(civilDate(isoDate));
}

/** One part of a date, e.g. `{ day: "numeric" }` → "17", `{ month: "long" }` → "juin". */
export function formatDatePart(isoDate: string, locale: string, options: Intl.DateTimeFormatOptions) {
  return new Intl.DateTimeFormat(intl(locale), { ...options, timeZone: "UTC" }).format(civilDate(isoDate));
}

/** Wall-clock time "HH:MM" in the reader's language ("15:00", "3:00 PM" is never used: en-GB). */
export function formatTime(hhmm: string, locale: string) {
  const [hours = 0, minutes = 0] = hhmm.split(":").map(Number);
  return new Intl.DateTimeFormat(intl(locale), { hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(new Date(Date.UTC(2000, 0, 1, hours, minutes)));
}

/**
 * Several dates on one line, the year once when they share it, a day only once:
 * "16 juin · 17 juin 2028" / "16. Juni · 17. Juni 2028".
 */
export function formatDateList(isoDates: readonly string[], locale: string, separator = " · ") {
  const dates = [...new Set(isoDates)].sort();
  const years = new Set(dates.map((d) => d.slice(0, 4)));
  if (years.size !== 1) return dates.map((d) => formatDate(d, locale)).join(separator);
  const parts = dates.map((d) => formatDatePart(d, locale, { day: "numeric", month: "long" }));
  return `${parts.join(separator)} ${[...years][0]}`;
}

/** Time as written in running text: "15 h", "15 h 30" in French (non-breaking spaces), else as `formatTime`. */
export function formatHour(hhmm: string, locale: string) {
  if (locale !== "fr") return formatTime(hhmm, locale);
  const [hours = "0", minutes = "00"] = hhmm.split(":");
  return `${Number(hours)} h${minutes === "00" ? "" : ` ${minutes}`}`;
}
