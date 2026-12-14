import { modules, wedding } from "@noces/wedding";
import { getRequestConfig } from "next-intl/server";
import type { UiLocale } from "../config/schema";
import { isWeddingLocale } from "./routing";

/** Messages of one package for every language Noces ships. */
export type MessageSource = Record<UiLocale, Record<string, unknown>>;

/**
 * next-intl request configuration of a wedding app: the messages of `sources` (core's, then the
 * app's own if any), then those of every module of wedding.config.ts, each under its namespace.
 * Usage in `i18n/request.ts`: `export default nocesRequestConfig([coreMessages])`.
 */
export function nocesRequestConfig(sources: MessageSource[]) {
  const all = [...sources, ...modules.flatMap((m) => (m.messages ? [m.messages] : []))];
  return getRequestConfig(async ({ requestLocale }) => {
    const requested = await requestLocale;
    const locale = (isWeddingLocale(requested) ? requested : wedding.locales.default) as UiLocale;
    return {
      locale,
      messages: Object.assign({}, ...all.map((source) => source[locale])),
      timeZone: wedding.timeZone,
    };
  });
}
