import { describe, expect, it } from "vitest";
import { defineGuests } from "../src/config";
import { canAnswer, guestsModule } from "../src/module";
import { wedding } from "./fixtures/wedding";

const session = (over: Partial<Parameters<typeof canAnswer>[0]> = {}) => ({ celebrations: wedding.celebrations, kind: "personal" as const, actions: ["rsvp"], ...over });

describe("guests module", () => {
  it("an answer page and its menu entry when a celebration asks for an RSVP", () => {
    const module = guestsModule(wedding);
    expect(module.pathnames).toEqual({ "/rsvp": { fr: "/repondre", de: "/antworten", en: "/rsvp" } });
    expect(module.site?.nav).toMatchObject([{ href: "/rsvp", label: "guests.nav.rsvp", emphasis: true }]);
    expect(module.admin?.nav?.map((n) => n.href)).toEqual(["/admin/invitations", "/admin/answers"]);
    expect(module.site?.privacy).toEqual(["guests.privacy.invitations", "guests.privacy.answers"]);
    expect(module.migrations?.folder).toMatch(/guests[/\\]drizzle$/);

    const noRsvp = { ...wedding, celebrations: wedding.celebrations.map((c) => ({ ...c, rsvp: false })) };
    const without = guestsModule(noRsvp);
    expect(without.pathnames).toEqual({});
    expect(without.site?.nav).toEqual([]);
    expect(without.admin?.nav?.map((n) => n.href)).toEqual(["/admin/invitations"]);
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
