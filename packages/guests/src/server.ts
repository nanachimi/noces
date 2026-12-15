import "server-only";
import { linkPath } from "@noces/core/access";
import { celebrationsFor, type UiLocale, type Wedding } from "@noces/core/config";
import { localePath } from "@noces/core/i18n";
import { requireModule } from "@noces/core/server";
import { siteOrigin } from "@noces/core/site-url";
import type { GuestsConfig } from "./config";
import { guestsMessages } from "./i18n/messages";
import { fillMessage } from "./invitations/message";

/* Server helpers of the guests module, for the request's wedding. */

/** The wedding and the module's settings; 404 when the wedding did not enable the module. */
export async function guestsSite() {
  const { site, settings } = await requireModule<GuestsConfig>("guests");
  return { site, wedding: site.wedding, config: settings };
}

/** Options of the invitation form. */
export const invitationOptions = (wedding: Wedding) => ({
  levels: wedding.accessLevels.map((l) => l.id),
  locales: wedding.locales.supported,
  maxPeople: wedding.rsvp?.maxGuests ?? 12,
});

/** Celebrations that ask for an answer, in order, and whether an access level shows one. */
export const askedCelebrations = (wedding: Wedding) =>
  [...wedding.celebrations].filter((c) => c.rsvp).sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
export const levelShows = (wedding: Wedding) => (level: string, celebration: string) => celebrationsFor(wedding, level).some((c) => c.id === celebration);

const couple = (wedding: Wedding) => wedding.couple.partners.map((p) => p.firstName).join(" & ");

/** Absolute address of a personal link, in the household's language. */
export async function invitationUrl(codeId: string, locale: string) {
  return `${await siteOrigin()}${localePath(locale, linkPath(codeId))}`;
}

/** Subject and text of the message sent with a link, in the household's language. */
export function invitationMessage(wedding: Wedding, config: GuestsConfig, name: string, url: string, locale: string) {
  const lang = (wedding.locales.supported.includes(locale as UiLocale) ? locale : wedding.locales.default) as UiLocale;
  const defaults = guestsMessages[lang].guests.invitation;
  const vars = { name, couple: couple(wedding), url };
  return {
    subject: fillMessage(config.subject?.[lang] ?? defaults.subject, vars),
    text: fillMessage(config.message?.[lang] ?? defaults.message, vars),
  };
}

/** Languages of the wedding, named in the reader's language ("allemand" for a French account). */
export function languageOptions(wedding: Wedding, reader: string) {
  const names = new Intl.DisplayNames([reader], { type: "language" });
  return wedding.locales.supported.map((code) => ({ id: code, label: names.of(code) ?? code }));
}
