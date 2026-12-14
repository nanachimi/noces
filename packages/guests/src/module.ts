import type { Wedding } from "@noces/core/config";
import type { NocesModule, SiteSession } from "@noces/core/modules";
import { guestsAdmin } from "./admin/i18n/guests";
import { defineGuests, type GuestsConfig, type GuestsInput } from "./config";
import { guestsMigrations } from "./db/migrations";
import { guestsMessages } from "./i18n/messages";
import { RSVP_ACTION } from "./rsvp/model";

/** Address of the answer page in every language Noces ships. */
export const RSVP_PATHNAMES = { fr: "/repondre", de: "/antworten", en: "/rsvp" } as const;

export type GuestsModule = NocesModule & { name: "guests"; config: GuestsConfig };

/** A session that may answer: a personal link with the RSVP action, seeing a celebration that asks for it. */
export const canAnswer = (session: SiteSession) =>
  session.kind === "personal" && session.actions.includes(RSVP_ACTION) && session.celebrations.some((c) => c.rsvp);

/**
 * The guests module, for `export const modules` in wedding.config.ts: `guestsModule(wedding)`, or
 * `guestsModule(wedding, { message: { fr: "…{url}…" } })`. Invitations per household with their
 * personal link, and the answer page when a celebration asks for an RSVP (`rsvp: true`).
 */
export function guestsModule(wedding: Wedding, input: GuestsInput = {}): GuestsModule {
  const config = defineGuests(wedding, input);
  const asks = wedding.celebrations.some((c) => c.rsvp);
  return {
    name: "guests",
    config,
    migrations: guestsMigrations,
    messages: guestsMessages,
    pathnames: asks ? { "/rsvp": RSVP_PATHNAMES } : {},
    site: {
      nav: asks ? [{ href: "/rsvp", label: "guests.nav.rsvp", emphasis: true, visible: canAnswer }] : [],
      privacy: ["guests.privacy.invitations", ...(asks ? ["guests.privacy.answers"] : [])],
    },
    admin: {
      sections: [guestsAdmin],
      nav: [{ href: "/admin/invitations", label: "nav.invitations" }, ...(asks ? [{ href: "/admin/answers", label: "nav.answers" }] : [])],
    },
  };
}
