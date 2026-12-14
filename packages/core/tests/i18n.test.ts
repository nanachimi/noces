import { describe, expect, it } from "vitest";
import { coreMessages } from "../src/i18n/messages";
import { internalPathname, localePath, localizedPathname } from "../src/i18n/pathnames";
import { safeNextPath } from "../src/next/next-path";

type Tree = { [key: string]: string | Tree };

/** Every "a.b.c" key with its text. */
function flatten(tree: Tree, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tree).flatMap(([key, value]) => (typeof value === "string" ? [[`${prefix}${key}`, value]] : Object.entries(flatten(value, `${prefix}${key}.`)))),
  );
}
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort();

describe("messages", () => {
  const fr = flatten(coreMessages.fr as Tree);

  it("same keys and placeholders in every language", () => {
    for (const locale of ["de", "en"] as const) {
      const other = flatten(coreMessages[locale] as Tree);
      expect(Object.keys(other).sort()).toEqual(Object.keys(fr).sort());
      for (const [key, text] of Object.entries(fr)) expect(placeholders(other[key]!), `${locale}: ${key}`).toEqual(placeholders(text));
    }
  });

  it("French typography: a non-breaking space before : ; ! ? and never a plain one", () => {
    for (const [key, text] of Object.entries(fr)) {
      expect(text, key).not.toMatch(/ [:;!?]/);
      expect(text, key).not.toMatch(/[^\s  ][;!?]/);
    }
  });
});

describe("translated addresses", () => {
  it("internal path ↔ address in each language, query and anchor kept", () => {
    expect(localizedPathname("de", "/access")).toBe("/zugang");
    expect(localePath("de", "/access?next=%2Fde")).toBe("/de/zugang?next=%2Fde");
    expect(localePath("fr", "/")).toBe("/fr");
    expect(localePath("en", "/privacy#cookies")).toBe("/en/privacy#cookies");
    expect(internalPathname("fr", "/mentions-legales")).toBe("/legal-notice");
    expect(internalPathname("de", "/acces")).toBe("/acces");
    expect(localePath("fr", "/unknown/page")).toBe("/fr/unknown/page");
  });
});

describe("safeNextPath", () => {
  it("only a path of this site, never the access screen", () => {
    expect(safeNextPath("/fr/programme?x=1", "/fr")).toBe("/fr/programme?x=1");
    for (const bad of ["//evil.example", "https://evil.example/fr", "/\\evil", "fr", 42, "/de/zugang", "/fr/acces?next=/fr", "/en/access/"]) {
      expect(safeNextPath(bad, "/fr")).toBe("/fr");
    }
  });
});
