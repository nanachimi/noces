import { describe, expect, it } from "vitest";
import { coreMessages } from "../src/i18n/messages";
import { formatDateList, formatHour, formatLongDate, formatTime } from "../src/i18n/format";
import { CORE_PATHNAMES, internalPathname, localePath, localizedPathname, mergePathnames } from "../src/i18n/pathnames";
import { localePathIn, switchLocalePath } from "../src/i18n/paths";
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

describe("addresses of modules", () => {
  it("merged after core's; a page declared twice stops the start", () => {
    const merged = mergePathnames(CORE_PATHNAMES, [{ "/programme": { fr: "/programme", de: "/programm", en: "/programme" } }]);
    expect(localePathIn(merged, "de", "/programme#civil")).toBe("/de/programm#civil");
    expect(() => mergePathnames(CORE_PATHNAMES, [{ "/access": "/x" }])).toThrow(/declared twice/);
    expect(() => mergePathnames(CORE_PATHNAMES, [{ "/faq": "/faq" }, { "/faq": "/faq" }])).toThrow(/declared twice/);
  });

  it("the same page in another language, from the address shown", () => {
    const table = mergePathnames(CORE_PATHNAMES, [{ "/programme": { fr: "/programme", de: "/programm", en: "/programme" } }]);
    expect(switchLocalePath(table, "de", "fr", "/de/programm")).toBe("/fr/programme");
    expect(switchLocalePath(table, "fr", "de", "/fr/mentions-legales")).toBe("/de/impressum");
    expect(switchLocalePath(table, "fr", "en", "/fr")).toBe("/en");
    expect(switchLocalePath(table, "fr", "en", "/fr/unknown")).toBe("/en/unknown");
  });
});

describe("dates and times", () => {
  it("in the reader's language, never shifted by a time zone", () => {
    expect(formatLongDate("2028-06-17", "fr")).toBe("samedi 17 juin 2028");
    expect(formatLongDate("2028-06-17", "de")).toBe("Samstag, 17. Juni 2028");
    expect(formatDateList(["2028-06-17", "2028-06-16", "2028-06-17"], "fr")).toBe("16 juin · 17 juin 2028");
    expect(formatDateList(["2028-12-31", "2029-01-01"], "en")).toBe("31 December 2028 · 1 January 2029");
    expect(formatHour("15:00", "fr")).toBe("15 h");
    expect(formatHour("09:30", "fr")).toBe("9 h 30");
    expect(formatHour("15:00", "de")).toBe("15:00");
    expect(formatTime("09:05", "en")).toBe("09:05");
  });
});
