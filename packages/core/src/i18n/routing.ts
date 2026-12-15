import { defineRouting } from "next-intl/routing";
import { cookieName } from "../access/cookies";
import { UI_LOCALES } from "../config/schema";
import { PATHNAMES } from "./pathnames";

/*
 * Language routing of the platform: every language Noces ships, prefix always present (/fr/…,
 * /de/…), translated addresses. Each wedding offers some of them: proxy.ts routes with the
 * wedding's own languages (`weddingRouting`) and pages answer 404 for the others.
 */
export const routing = defineRouting({
  locales: UI_LOCALES,
  defaultLocale: UI_LOCALES[0],
  localePrefix: "always",
  localeDetection: true,
  localeCookie: { name: cookieName("locale"), maxAge: 60 * 60 * 24 * 365, sameSite: "lax", path: "/" },
  pathnames: PATHNAMES as Record<string, string | Record<string, string>>,
});

/** The routing of one wedding: its languages, its default language first on "/". */
export const weddingRouting = (locales: { default: string; supported: readonly string[] }) =>
  defineRouting({ ...routing, locales: locales.supported as string[], defaultLocale: locales.default });

/** A language Noces ships (the wedding may still not offer it). */
export const isUiLocale = (value: unknown): value is string => typeof value === "string" && (UI_LOCALES as readonly string[]).includes(value);
