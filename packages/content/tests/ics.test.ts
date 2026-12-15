import { describe, expect, it } from "vitest";
import { celebrationIcs, mapUrls, shownVenue } from "../src/celebration";
import { defineContent } from "../src/config";
import { escapeIcsText, foldIcsLine, wallTimeToUtc } from "../src/ics";
import { contentInput, wedding } from "./fixtures/wedding";

const content = defineContent(wedding, contentInput);
const [civil, party] = wedding.celebrations as [(typeof wedding.celebrations)[0], (typeof wedding.celebrations)[0]];
const labels = { startsAt: (time: string) => `Rendez-vous à ${time}`, timeToConfirm: "Horaire à confirmer" };
const stamp = new Date("2027-01-01T00:00:00Z");
const unfold = (ics: string) => ics.replace(/\r\n /g, "");

describe("iCalendar", () => {
  it("wall-clock time of the wedding to UTC, daylight saving included", () => {
    expect(wallTimeToUtc("2028-05-12", "15:30", "Europe/Paris").toISOString()).toBe("2028-05-12T13:30:00.000Z");
    expect(wallTimeToUtc("2028-01-12", "15:30", "Europe/Paris").toISOString()).toBe("2028-01-12T14:30:00.000Z");
    expect(wallTimeToUtc("2028-03-26", "03:30", "Europe/Paris").toISOString()).toBe("2028-03-26T01:30:00.000Z");
    expect(wallTimeToUtc("2028-05-12", "01:00", "Europe/Paris", 1).toISOString()).toBe("2028-05-12T23:00:00.000Z");
  });

  it("escapes text and folds lines at 75 bytes without splitting a character", () => {
    expect(escapeIcsText("a;b,c\\d\ne")).toBe("a\\;b\\,c\\\\d\\ne");
    const folded = foldIcsLine(`DESCRIPTION:${"é".repeat(60)}`);
    for (const line of folded.split("\r\n")) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    expect(folded.replace(/\r\n /g, "")).toBe(`DESCRIPTION:${"é".repeat(60)}`);
  });

  it("a timed celebration with a confirmed venue", () => {
    const ics = unfold(celebrationIcs({ wedding, weddingSlug: "test-wedding", celebration: civil, entry: content.programme?.celebrations.civil, locale: "fr", labels, url: "https://example.com/fr/programme#civil", stamp }));
    expect(ics).toContain("DTSTART:20280512T133000Z\r\nDTEND:20280512T141500Z");
    expect(ics).toContain("SUMMARY:Civil · Alex & Robin");
    expect(ics).toContain("DESCRIPTION:Rendez-vous à 15:30\\nÀ la mairie");
    expect(ics).toContain("LOCATION:Mairie\\, 2 rue de la Paix\\, Nantes\\, France");
    expect(ics).toContain("UID:civil-2028-05-12@test-wedding.noces");
    expect(ics).toContain("URL:https://example.com/fr/programme#civil");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("time to be confirmed: the whole day; venue not confirmed: the city only", () => {
    const ics = unfold(celebrationIcs({ wedding, weddingSlug: "test-wedding", celebration: party, locale: "en", labels, stamp }));
    expect(ics).toContain("DTSTART;VALUE=DATE:20280513\r\nDTEND;VALUE=DATE:20280514");
    expect(ics).toContain("DESCRIPTION:Horaire à confirmer");
    expect(ics).toContain("LOCATION:Nantes\\, France");
    expect(ics).not.toContain("URL:");
  });

  it("venue shown only once confirmed, map search from the address or the couple's query", () => {
    expect(shownVenue(party)).toEqual({ confirmed: false, city: "Nantes", country: "France" });
    expect(shownVenue(civil)).toMatchObject({ confirmed: true, mapQuery: "Mairie, 2 rue de la Paix, Nantes, France" });
    expect(shownVenue(civil, { steps: [], mapQuery: "8FVC9G8F+6X" })).toMatchObject({ mapQuery: "8FVC9G8F+6X" });
    expect(mapUrls("A & B").google).toBe("https://www.google.com/maps/search/?api=1&query=A%20%26%20B");
  });
});
