/** A two-letter language code, e.g. "fr", "de", "en". */
export type Locale = string;

/** A text written in every language the wedding supports: `{ fr: "…", de: "…" }`. */
export type LocalizedText = Readonly<Record<Locale, string>>;

/** The text in `locale`, or in `fallback` when it is missing (never an empty string). */
export function pickText(text: LocalizedText, locale: Locale, fallback: Locale): string {
  return text[locale] || text[fallback] || "";
}
