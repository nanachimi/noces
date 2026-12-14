import { describe, expect, it } from "vitest";
import { guestsAdmin } from "../src/admin/i18n/guests";
import { guestsMessages } from "../src/i18n/messages";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tree).flatMap(([key, value]) => (typeof value === "string" ? [[`${prefix}${key}`, value]] : Object.entries(flatten(value, `${prefix}${key}.`)))),
  );
}
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort();

describe("guests messages", () => {
  const fr = flatten(guestsMessages.fr as Tree);

  it("under the module's namespace, same keys and placeholders in every language", () => {
    expect(Object.keys(guestsMessages.fr)).toEqual(["guests"]);
    for (const locale of ["de", "en"] as const) {
      const other = flatten(guestsMessages[locale] as Tree);
      expect(Object.keys(other).sort()).toEqual(Object.keys(fr).sort());
      for (const [key, text] of Object.entries(fr)) expect(placeholders(other[key]!), `${locale}: ${key}`).toEqual(placeholders(text));
    }
  });

  it("back-office texts: same keys and placeholders in fr, de and en", () => {
    for (const locale of ["de", "en"] as const) {
      expect(Object.keys(guestsAdmin[locale]).sort()).toEqual(Object.keys(guestsAdmin.fr).sort());
      for (const [key, text] of Object.entries(guestsAdmin.fr)) expect(placeholders(guestsAdmin[locale][key as keyof typeof guestsAdmin.fr]), `${locale}: ${key}`).toEqual(placeholders(text));
    }
  });

  it("French typography: a non-breaking space before : ; ! ? » and after «", () => {
    for (const [key, text] of [...Object.entries(fr), ...Object.entries(guestsAdmin.fr)]) {
      expect(text, key).not.toMatch(/ [:;!?»]|« /);
      expect(text, key).not.toMatch(/[^\s  ][;!?]/);
    }
  });
});
