import { describe, expect, it } from "vitest";
import { defineContent } from "../src/config";
import { contentFiles, visibleContacts, visibleFaq, visibleInfoSections, visiblePages, visiblePhotos } from "../src/visibility";
import { contentInput, wedding } from "./fixtures/wedding";

const content = defineContent(wedding, contentInput);
const all = wedding.celebrations;
const partyOnly = all.filter((c) => c.id === "party");

describe("visibility, decided from the celebrations the session sees", () => {
  it("FAQ: sections and questions of the session, numbered in reading order", () => {
    expect(visibleFaq(content, all).map((s) => [s.id, s.items.map((i) => `${i.number}:${i.id}`)])).toEqual([
      ["general", ["1:kids", "2:civil-photo"]],
      ["civil-only", ["3:dress"]],
    ]);
    expect(visibleFaq(content, partyOnly).map((s) => [s.id, s.items.map((i) => `${i.number}:${i.id}`)])).toEqual([["general", ["1:kids"]]]);
  });

  it("info sections, contacts and photos", () => {
    expect(visibleInfoSections(content, partyOnly)).toEqual([]);
    expect(visibleInfoSections(content, all).map((s) => s.id)).toEqual(["parking"]);
    expect(visibleContacts(content, partyOnly).map((c) => c.name)).toEqual(["Sam"]);
    expect(visiblePhotos(content, partyOnly).map((p) => p.file)).toEqual(["gallery/a.jpg"]);
    expect(visiblePhotos(content, all).map((p) => p.file)).toEqual(["gallery/a.jpg", "gallery/b.jpg"]);
  });

  it("private pictures: only those shown to the session", () => {
    expect([...contentFiles(content, partyOnly)]).toEqual(["gallery/a.jpg"]);
    expect([...contentFiles(content, all)].sort()).toEqual(["faq/hall.jpg", "gallery/a.jpg", "gallery/b.jpg"]);
    expect([...contentFiles(content, [])]).toEqual(["gallery/a.jpg"]);
    expect(contentFiles(content, null).size).toBe(3);
  });

  it("pages with something for the session", () => {
    expect(visiblePages(content, all)).toEqual({ programme: true, info: true, faq: true, gallery: true, story: false });
    expect(visiblePages(content, [])).toEqual({ programme: false, info: true, faq: true, gallery: true, story: false });
    const bare = defineContent(wedding, { info: { venues: false }, contacts: [{ name: "Lou", email: "lou@example.com", celebrations: ["civil"] }] });
    expect(visiblePages(bare, partyOnly).info).toBe(false);
    expect(visiblePages(bare, all).info).toBe(true);
  });
});
