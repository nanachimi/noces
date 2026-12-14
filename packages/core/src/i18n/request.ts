import { wedding } from "@noces/wedding";
import { getRequestConfig } from "next-intl/server";
import type { UiLocale } from "../config/schema";
import { isWeddingLocale } from "./routing";

/** Messages of one package for every language Noces ships. */
export type MessageSource = Record<UiLocale, Record<string, unknown>>;

/**
 * next-intl request configuration of a wedding app: the messages of core and of every enabled
 * module, merged, then the app's own overrides. Usage in `i18n/request.ts`:
 * `export default nocesRequestConfig([coreMessages, rsvpMessages])`.
 */
export function nocesRequestConfig(sources: MessageSource[]) {
  return getRequestConfig(async ({ requestLocale }) => {
    const requested = await requestLocale;
    const locale = (isWeddingLocale(requested) ? requested : wedding.locales.default) as UiLocale;
    return {
      locale,
      messages: Object.assign({}, ...sources.map((source) => source[locale])),
      timeZone: wedding.timeZone,
    };
  });
}
