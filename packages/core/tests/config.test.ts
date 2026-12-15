import { describe, expect, it } from "vitest";
import { celebrationsFor, contrastRatio, defineWedding, monogram, pickText, type WeddingInput, WeddingConfigError } from "../src/config";

const base: WeddingInput = {
  couple: { partners: [{ firstName: "Camille" }, { firstName: "Sacha" }] },
  locales: { default: "fr", supported: ["fr", "en"] },
  timeZone: "Europe/Paris",
  celebrations: [
    {
      id: "reception",
      kind: "reception",
      title: { fr: "Réception", en: "Reception" },
      date: "2028-06-17",
      time: "19:00",
      venue: { city: "Lyon", country: "France" },
      rsvp: true,
    },
    {
      id: "civil",
      kind: "civil",
      title: { fr: "Mariage civil", en: "Civil ceremony" },
      date: "2028-06-17",
      venue: { city: "Lyon", country: "France", address: "Place de la Comédie", confirmed: true },
    },
  ],
  accessLevels: [
    { id: "everyone", label: { fr: "Tout le mariage", en: "The whole wedding" }, celebrations: ["civil", "reception"] },
    { id: "evening", label: { fr: "Soirée", en: "Evening" }, celebrations: ["reception"] },
  ],
  rsvp: { deadline: "2028-04-30" },
  legal: {
    publisher: "Camille D. et Sacha M.",
    contactEmail: "contact@example.com",
    hosting: "Hébergeur Exemple",
    databaseRegion: { fr: "Irlande", en: "Ireland" },
    deletionDate: "2028-10-01",
  },
};

const issues = (input: WeddingInput) => {
  try {
    defineWedding(input);
    return [];
  } catch (error) {
    if (error instanceof WeddingConfigError) return error.issues;
    throw error;
  }
};

describe("defineWedding", () => {
  it("accepts a valid wedding and applies defaults", () => {
    const wedding = defineWedding(base);
    expect(wedding.rsvp?.maxGuests).toBe(12);
    expect(wedding.celebrations[1]).toMatchObject({ time: null, rsvp: false });
    expect(wedding.celebrations[0]?.venue.confirmed).toBe(false);
  });

  it("lists every problem at once", () => {
    const found = issues({
      ...base,
      locales: { default: "de", supported: ["fr", "en", "fr"] },
      accessLevels: [{ id: "everyone", label: { fr: "Tout", en: "All" }, celebrations: ["dot"] }],
    });
    expect(found).toEqual(
      expect.arrayContaining([
        "locales.supported: a language is listed twice",
        'locales.default: "de" is not in locales.supported',
        'accessLevels.0.celebrations: unknown celebration "dot"',
      ]),
    );
  });

  it("requires every text in every supported language, and no other", () => {
    const [first, second] = base.celebrations;
    expect(issues({ ...base, celebrations: [{ ...first!, title: { fr: "Réception" } }, second!] })).toEqual(['celebrations.0.title: missing "en" text']);
    expect(issues({ ...base, celebrations: [{ ...first!, title: { fr: "Réception", en: "Reception", de: "Empfang" } }, second!] })).toEqual([
      'celebrations.0.title: "de" is not a supported language',
    ]);
  });

  it("refuses duplicate ids, an RSVP without deadline and malformed fields", () => {
    const [first] = base.celebrations;
    expect(issues({ ...base, celebrations: [first!, first!] })).toContain('celebrations: id "reception" is used twice');
    expect(issues({ ...base, rsvp: undefined })).toEqual(["rsvp: a celebration asks for an RSVP but no rsvp.deadline is set"]);
    expect(issues({ ...base, accessLevels: [{ ...base.accessLevels[0]!, id: "Tout le monde" }] })[0]).toMatch(/^accessLevels\.0\.id: /);
    expect(issues({ ...base, celebrations: [{ ...first!, time: "25:00" }] })[0]).toMatch(/^celebrations\.0\.time: /);
  });
});

describe("theme and legal", () => {
  it("default colours pass; a hard-to-read pair is refused; deletion after the wedding", () => {
    expect(defineWedding(base).theme.colors.primary).toBe("#1f2a44");
    expect(defineWedding({ ...base, theme: { colors: { accent: "#d4b483" } } }).theme.colors.accent).toBe("#d4b483");
    expect(issues({ ...base, theme: { colors: { muted: "#bbbbbb" } } })).toEqual([
      expect.stringMatching(/^theme\.colors: muted on background has a contrast of 1\.\d\d:1, 4\.5:1 at least$/),
      expect.stringMatching(/^theme\.colors: muted on surface /),
    ]);
    expect(issues({ ...base, theme: { colors: { primary: "#zzzzzz" } } })[0]).toMatch(/^theme\.colors\.primary: /);
    expect(defineWedding({ ...base, theme: { preset: "minimal", fonts: { display: "didone" } } }).theme).toMatchObject({ preset: "minimal", shape: "square", fonts: { display: "didone", body: "modern-sans" } });
    expect(issues({ ...base, theme: { preset: "baroque" as "classic" } })[0]).toMatch(/^theme\.preset: one of classic, garden, riviera, minimal$/);
    expect(issues({ ...base, legal: { ...base.legal, deletionDate: "2028-06-17" } })).toEqual(["legal.deletionDate: must come after the last celebration"]);
  });

  it("WCAG contrast ratio", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 5);
    expect(contrastRatio("#ffffff", "#ffffff")).toBe(1);
  });
});

describe("queries", () => {
  const wedding = defineWedding(base);

  it("monogram from the first names unless configured", () => {
    expect(monogram(wedding)).toBe("C&S");
    expect(monogram(defineWedding({ ...base, couple: { ...base.couple, monogram: "C·S" } }))).toBe("C·S");
  });

  it("an access level reveals only its celebrations, in order; an unknown level nothing", () => {
    expect(celebrationsFor(wedding, "everyone").map((c) => c.id)).toEqual(["civil", "reception"]);
    expect(celebrationsFor(wedding, "evening").map((c) => c.id)).toEqual(["reception"]);
    expect(celebrationsFor(wedding, "nobody")).toEqual([]);
  });

  it("pickText falls back to the default language", () => {
    expect(pickText({ fr: "Bonjour", en: "Hello" }, "en", "fr")).toBe("Hello");
    expect(pickText({ fr: "Bonjour" }, "de", "fr")).toBe("Bonjour");
  });
});
