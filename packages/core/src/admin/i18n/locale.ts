import { UI_LOCALES, type UiLocale } from "../../config/schema";

/** A language of the back-office (any language Noces ships, whatever the wedding's). */
export const isAdminLocale = (value: unknown): value is UiLocale => typeof value === "string" && (UI_LOCALES as readonly string[]).includes(value);
