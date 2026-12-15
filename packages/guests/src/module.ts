import type { Wedding } from "@noces/core/config";
import { defineModule, type SiteSession } from "@noces/core/modules";
import { guestsAdmin } from "./admin/i18n/guests";
import { defineGuests, type GuestsConfig, type GuestsInput } from "./config";
import { guestsMigrations } from "./db/migrations";
import { guestsMessages } from "./i18n/messages";
import { RSVP_ACTION } from "./rsvp/model";

/** Address of the answer page in every language Noces ships. */
export const RSVP_PATHNAMES = { fr: "/repondre", de: "/antworten", en: "/rsvp" } as const;

/** A session that may answer: a personal link with the RSVP action, seeing a celebration that asks for it. */
export const canAnswer = (session: SiteSession) =>
  session.kind === "personal" && session.actions.includes(RSVP_ACTION) && session.celebrations.some((c) => c.rsvp);

/** The wedding asks for answers: one of its celebrations has `rsvp: true`. */
export const asksRsvp = (wedding: Wedding) => wedding.celebrations.some((c) => c.rsvp);

/**
 * The guests module, for `export const modules` in noces.config.ts. A wedding enables it with
 * `{ name: "guests" }`, or with its own message: `{ name: "guests", settings: { message: { fr:
 * "…{url}…" } } }`. Invitations per household with their personal link, and the answer page when
 * a celebration asks for an RSVP (`rsvp: true`).
 */
export const guestsModule = defineModule<GuestsConfig>({
  name: "guests",
  migrations: guestsMigrations,
  messages: guestsMessages,
  settings: (wedding, input) => defineGuests(wedding, input as GuestsInput),
  pathnames: { "/rsvp": RSVP_PATHNAMES },
  site: {
    nav: [{ href: "/rsvp", label: "guests.nav.rsvp", emphasis: true, visible: (session) => canAnswer(session) }],
    privacy: ({ wedding }) => ["guests.privacy.invitations", ...(asksRsvp(wedding) ? ["guests.privacy.answers"] : [])],
  },
  admin: {
    sections: [guestsAdmin],
    nav: [
      { href: "/admin/invitations", label: "nav.invitations" },
      { href: "/admin/answers", label: "nav.answers", visible: ({ wedding }) => asksRsvp(wedding) },
    ],
  },
});
