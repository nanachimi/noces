import type { UiLocale } from "../config/schema";

/** Full BCP 47 tags used by Intl (dates, times, numbers). */
export const INTL_LOCALE: Record<UiLocale, string> = { fr: "fr-FR", de: "de-DE", en: "en-GB" };

/** Language names, each in its own language (language switcher). */
export const LANGUAGE_NAMES: Record<UiLocale, string> = { fr: "Français", de: "Deutsch", en: "English" };
