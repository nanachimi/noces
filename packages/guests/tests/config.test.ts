import { describe, expect, it } from "vitest";
import { defineGuests } from "../src/config";
import { canAnswer, guestsModule } from "../src/module";
import { wedding } from "./fixtures/wedding";

const session = (over: Partial<Parameters<typeof canAnswer>[0]> = {}) => ({ celebrations: wedding.celebrations, kind: "personal" as const, actions: ["rsvp"], ...over });

describe("guests module", () => {
  it("the answer page, its menu entry and the answers in the back-office when a celebration asks for an RSVP", () => {
    const context = (w: typeof wedding) => ({ wedding: w, settings: guestsModule.settings!(w, {}) });
    const adminNav = (w: typeof wedding) => guestsModule.admin?.nav?.filter((n) => n.visible?.(context(w)) ?? true).map((n) => n.href);
    expect(guestsModule.pathnames).toEqual({ "/rsvp": { fr: "/repondre", de: "/antworten", en: "/rsvp" } });
    expect(guestsModule.site?.nav).toMatchObject([{ href: "/rsvp", label: "guests.nav.rsvp", emphasis: true }]);
    expect(adminNav(wedding)).toEqual(["/admin/invitations", "/admin/answers"]);
    expect(guestsModule.site?.privacy?.(context(wedding))).toEqual(["guests.privacy.invitations", "guests.privacy.answers"]);
    expect(guestsModule.migrations?.folder).toMatch(/guests[/\\]drizzle$/);

    const noRsvp = { ...wedding, celebrations: wedding.celebrations.map((c) => ({ ...c, rsvp: false })) };
    expect(guestsModule.site?.nav?.[0]?.visible?.(session({ celebrations: noRsvp.celebrations }), context(noRsvp))).toBe(false);
    expect(adminNav(noRsvp)).toEqual(["/admin/invitations"]);
    expect(guestsModule.site?.privacy?.(context(noRsvp))).toEqual(["guests.privacy.invitations"]);
  });

  it("only a personal link with the RSVP action, seeing a celebration that asks, may answer", () => {
    expect(canAnswer(session())).toBe(true);
    expect(canAnswer(session({ kind: "collective" }))).toBe(false);
    expect(canAnswer(session({ actions: [] }))).toBe(false);
    expect(canAnswer(session({ celebrations: wedding.celebrations.filter((c) => c.id === "civil") }))).toBe(false);
  });

  it("a custom message in every language, with the link", () => {
    expect(defineGuests(wedding, { message: { fr: "Bonjour {name} : {url}", en: "Hello {name}: {url}" } }).message?.en).toBe("Hello {name}: {url}");
    expect(() => defineGuests(wedding, { message: { fr: "Bonjour {name}", en: "Hello {url}" } })).toThrow(/guests.message.fr: must contain \{url\}/);
    expect(() => defineGuests(wedding, { subject: { fr: "Invitation" } })).toThrow(/guests.subject: missing "en" text/);
  });
});
