import { internalPathname } from "../i18n/pathnames";

const BASE = "http://noces.invalid";

/**
 * Where to go back after entering the code: only a path of this site (no `//host`, no `\`, no
 * absolute URL), never the access screen itself; else `fallback`.
 */
export function safeNextPath(value: unknown, fallback: string) {
  if (typeof value !== "string" || !value.startsWith("/") || value.includes("\\")) return fallback;
  try {
    const url = new URL(value, BASE);
    if (url.origin !== BASE) return fallback;
    const [, locale = "", ...rest] = url.pathname.split("/");
    if (/^[a-z]{2}$/.test(locale) && internalPathname(locale, `/${rest.join("/")}`).replace(/\/+$/, "") === "/access") return fallback;
    return `${url.pathname}${url.search}`;
  } catch {
    return fallback;
  }
}
