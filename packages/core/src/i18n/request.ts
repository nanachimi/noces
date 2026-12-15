import { modules } from "@noces/app";
import { headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { UI_LOCALES, type UiLocale } from "../config/schema";
import { signedForward } from "../next/forwarded";
import { siteBySlug } from "../tenancy/resolve";

/** Messages of one package for every language Noces ships. */
export type MessageSource = Record<UiLocale, Record<string, unknown>>;

/**
 * next-intl request configuration of the app: the messages of `sources` (core's, then the app's
 * own if any), then those of every module of the app, each under its namespace; the time zone of
 * the request's wedding. Usage in `i18n/request.ts`: `export default nocesRequestConfig([coreMessages])`.
 */
export function nocesRequestConfig(sources: MessageSource[]) {
  const all = [...sources, ...modules.flatMap((m) => (m.messages ? [m.messages] : []))];
  return getRequestConfig(async ({ requestLocale }) => {
    const requested = await requestLocale;
    const forwarded = signedForward(await headers());
    const site = forwarded ? await siteBySlug(forwarded.slug) : null;
    const supported: readonly string[] = site?.wedding.locales.supported ?? UI_LOCALES;
    const locale = (requested && supported.includes(requested) ? requested : (site?.wedding.locales.default ?? UI_LOCALES[0])) as UiLocale;
    return {
      locale,
      messages: Object.assign({}, ...all.map((source) => source[locale])),
      timeZone: site?.wedding.timeZone ?? "UTC",
    };
  });
}
