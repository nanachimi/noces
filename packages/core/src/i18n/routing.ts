import { wedding } from "@noces/wedding";
import { defineRouting } from "next-intl/routing";
import { cookieName } from "../access/cookies";
import { PATHNAMES } from "./pathnames";

/*
 * Language routing of the wedding: its languages from wedding.config.ts, prefix always present
 * (/fr/…, /de/…), language detected from the cookie then the browser on "/", translated addresses.
 */
export const routing = defineRouting({
  locales: wedding.locales.supported,
  defaultLocale: wedding.locales.default,
  localePrefix: "always",
  localeDetection: true,
  localeCookie: { name: cookieName(wedding.id, "locale"), maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/" },
  pathnames: PATHNAMES as Record<string, string | Record<string, string>>,
});

export const isWeddingLocale = (value: unknown): value is string => typeof value === "string" && wedding.locales.supported.includes(value as never);
