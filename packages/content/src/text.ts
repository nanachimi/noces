import { pickText } from "@noces/core/config";
import { wedding } from "@noces/wedding";

/** A text of the configuration in `locale` (or the wedding's default language). */
export const tr = (value: Readonly<Record<string, string>>, locale: string) => pickText(value, locale, wedding.locales.default);
