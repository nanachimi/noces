import { describe, expect, it } from "vitest";
import { contentMessages } from "../src/i18n/messages";

type Tree = { [key: string]: string | Tree };

function flatten(tree: Tree, prefix = ""): Record<string, string> {
  return Object.fromEntries(
    Object.entries(tree).flatMap(([key, value]) => (typeof value === "string" ? [[`${prefix}${key}`, value]] : Object.entries(flatten(value, `${prefix}${key}.`)))),
  );
}
const placeholders = (text: string) => [...text.matchAll(/\{(\w+)/g)].map((m) => m[1]).sort();

describe("content messages", () => {
  const fr = flatten(contentMessages.fr as Tree);

  it("under the module's namespace, same keys and placeholders in every language", () => {
    expect(Object.keys(contentMessages.fr)).toEqual(["content"]);
    for (const locale of ["de", "en"] as const) {
      const other = flatten(contentMessages[locale] as Tree);
      expect(Object.keys(other).sort()).toEqual(Object.keys(fr).sort());
      for (const [key, text] of Object.entries(fr)) expect(placeholders(other[key]!), `${locale}: ${key}`).toEqual(placeholders(text));
    }
  });

  it("French typography: a non-breaking space before : ; ! ? and never a plain one", () => {
    for (const [key, text] of Object.entries(fr)) {
      expect(text, key).not.toMatch(/ [:;!?]/);
      expect(text, key).not.toMatch(/[^\s  ][;!?]/);
    }
  });
});
