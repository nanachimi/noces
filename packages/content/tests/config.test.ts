import { WeddingConfigError } from "@noces/core/config";
import { describe, expect, it } from "vitest";
import { type ContentInput, defineContent, stepMinutes } from "../src/config";
import { contentModule } from "../src/module";
import { contentInput, wedding } from "./fixtures/wedding";

function issues(input: ContentInput): string[] {
  try {
    defineContent(wedding, input);
    return [];
  } catch (error) {
    if (error instanceof WeddingConfigError) return error.issues;
    throw error;
  }
}

describe("defineContent", () => {
  it("accepts the fixture and applies defaults", () => {
    const content = defineContent(wedding, contentInput);
    expect(content.home).toEqual({});
    expect(content.info?.venues).toBe(true);
    expect(content.contacts[1]?.whatsapp).toBe(false);
    expect(content.faq?.sections[0]?.items[0]?.open).toBe(false);
  });

  it("refuses unknown celebrations, wherever they are named", () => {
    expect(
      issues({
        programme: { celebrations: { brunch: {} } },
        gallery: { photos: [{ file: "a.jpg", alt: { fr: "A", en: "A" }, celebrations: ["brunch"] }] },
      }),
    ).toEqual(['content.gallery.photos.0.celebrations: unknown celebration "brunch"', 'content.programme.celebrations: unknown celebration "brunch"']);
  });

  it("refuses an end time without a start time, and steps out of order (past midnight is fine)", () => {
    expect(issues({ programme: { celebrations: { party: { endTime: "23:00" } } } })).toEqual(["content.programme.celebrations.party.endTime: the celebration has no start time yet"]);
    const step = (time: string) => ({ time, title: { fr: "x", en: "x" } });
    expect(issues({ programme: { celebrations: { civil: { steps: [step("16:00"), step("15:00")] } } } })).toEqual(["content.programme.celebrations.civil.steps: times must be in order"]);
    expect(issues({ programme: { celebrations: { civil: { steps: [step("22:00"), step("23:30"), step("01:00")] } } } })).toEqual([]);
    expect(stepMinutes(["23:30", "00:15", "02:00"])).toEqual([1410, 1455, 1560]);
  });

  it("refuses duplicate ids and photos", () => {
    const section = { id: "a", title: { fr: "A", en: "A" }, items: [{ id: "q", question: { fr: "Q", en: "Q" }, answer: [{ type: "divider" as const }] }] };
    const photo = { file: "a.jpg", alt: { fr: "A", en: "A" } };
    expect(issues({ faq: { sections: [section, section] }, gallery: { photos: [photo, photo] } })).toEqual([
      'content.faq.sections: id "a" is used twice',
      'content.faq: question id "q" is used twice',
      'content.gallery.photos: "a.jpg" is listed twice',
    ]);
  });

  it("every text in every language of the wedding, no other", () => {
    expect(issues({ story: { title: { fr: "Notre histoire" }, blocks: [{ type: "paragraph", text: { fr: "Il était une fois", en: "Once", de: "Es war" } }] } })).toEqual([
      'content.story.title: missing "en" text',
      'content.story.blocks.0.text: "de" is not a supported language',
    ]);
  });

  it("checks pictures, links and contacts", () => {
    const alt = { fr: "A", en: "A" };
    expect(issues({ gallery: { photos: [{ file: "../secret.jpg", alt }] } })[0]).toMatch(/^content\.gallery\.photos\.0\.file: a JPEG, PNG or WebP file/);
    expect(issues({ story: { title: alt, blocks: [{ type: "link", href: "javascript:alert(1)", label: alt }] } })).toHaveLength(1);
    expect(issues({ story: { title: alt, blocks: [{ type: "link", href: "http://example.com", label: alt }] } })).toHaveLength(1);
    expect(issues({ story: { title: alt, blocks: [{ type: "link", href: "/info#parking", label: alt }] } })).toEqual([]);
    expect(issues({ contacts: [{ name: "Sam" }] })).toEqual(["content.contacts.0: a phone number or an e-mail address"]);
    expect(issues({ contacts: [{ name: "Sam", email: "sam@example.com", whatsapp: true }] })).toEqual(["content.contacts.0.whatsapp: whatsapp needs a phone number"]);
    expect(issues({ contacts: [{ name: "Sam", phone: "06 00 00 00 00" }] })[0]).toMatch(/international number/);
  });
});

describe("contentModule", () => {
  const session = (ids: string[]) => ({ celebrations: wedding.celebrations.filter((c) => ids.includes(c.id)), kind: "collective" as const, actions: [] });
  const visible = (settings: object, href: string, ids: string[]) => {
    const item = contentModule.site?.nav?.find((n) => n.href === href);
    return item?.visible?.(session(ids), { wedding, settings: contentModule.settings!(wedding, settings) });
  };

  it("declares every page it may serve; its settings are the wedding's content, validated against it", () => {
    expect(Object.keys(contentModule.pathnames ?? {})).toEqual(["/programme", "/info", "/faq", "/gallery", "/story"]);
    expect(() => contentModule.settings!(wedding, { faq: { sections: [] } })).toThrow(WeddingConfigError);
  });

  it("shows a menu entry only for a page the couple wrote, with something for the session", () => {
    expect(visible({ faq: contentInput.faq }, "/faq", ["civil", "party"])).toBe(true);
    expect(visible({ faq: contentInput.faq }, "/story", ["civil", "party"])).toBe(false);
    const gallery = { gallery: { photos: [contentInput.gallery.photos[1]!] } };
    expect(visible(gallery, "/gallery", ["party"])).toBe(false);
    expect(visible(gallery, "/gallery", ["civil", "party"])).toBe(true);
  });
});
