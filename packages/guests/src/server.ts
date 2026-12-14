import "server-only";
import { linkPath } from "@noces/core/access";
import { celebrationsFor, type UiLocale } from "@noces/core/config";
import { localePath } from "@noces/core/i18n";
import { siteOrigin } from "@noces/core/site-url";
import { modules, wedding } from "@noces/wedding";
import type { GuestsConfig } from "./config";
import { guestsMessages } from "./i18n/messages";
import { fillMessage } from "./invitations/message";
import type { GuestsModule } from "./module";

/* Server helpers of the guests module that read the wedding's configuration. */

/** The module's settings, as listed in wedding.config.ts. */
export function guestsConfig(): GuestsConfig {
  const module = modules.find((m): m is GuestsModule => m.name === "guests");
  return module?.config ?? {};
}

/** Options of the invitation form. */
export const invitationOptions = () => ({
  levels: wedding.accessLevels.map((l) => l.id),
  locales: wedding.locales.supported,
  maxPeople: wedding.rsvp?.maxGuests ?? 12,
});

/** Celebrations that ask for an answer, in order, and whether an access level shows one. */
export const askedCelebrations = () => [...wedding.celebrations].filter((c) => c.rsvp).sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
export const levelShows = (level: string, celebration: string) => celebrationsFor(wedding, level).some((c) => c.id === celebration);

const couple = () => wedding.couple.partners.map((p) => p.firstName).join(" & ");

/** Absolute address of a personal link, in the household's language. */
export async function invitationUrl(codeId: string, locale: string) {
  return `${await siteOrigin()}${localePath(locale, linkPath(codeId))}`;
}

/** Subject and text of the message sent with a link, in the household's language. */
export function invitationMessage(name: string, url: string, locale: string) {
  const config = guestsConfig();
  const lang = (wedding.locales.supported.includes(locale as UiLocale) ? locale : wedding.locales.default) as UiLocale;
  const defaults = guestsMessages[lang].guests.invitation;
  const vars = { name, couple: couple(), url };
  return {
    subject: fillMessage(config.subject?.[lang] ?? defaults.subject, vars),
    text: fillMessage(config.message?.[lang] ?? defaults.message, vars),
  };
}

/** Languages of the wedding, named in the reader's language ("allemand" for a French account). */
export function languageOptions(reader: string) {
  const names = new Intl.DisplayNames([reader], { type: "language" });
  return wedding.locales.supported.map((code) => ({ id: code, label: names.of(code) ?? code }));
}
