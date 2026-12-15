import { type Celebration, pickText, type Wedding } from "@noces/core/config";
import type { ProgrammeEntry } from "./config";
import { buildIcs, wallTimeToUtc } from "./ics";

/*
 * What guests are told about a celebration's place and time. Until the venue is confirmed (and
 * has an address), only the city is given: no name, no address, no map. Until the time is known,
 * "to be confirmed": never an invented hour.
 */

export type ShownVenue =
  | { confirmed: true; name: string | undefined; address: string; city: string; country: string; mapQuery: string }
  | { confirmed: false; city: string; country: string };

export function shownVenue(celebration: Celebration, entry?: ProgrammeEntry): ShownVenue {
  const { venue } = celebration;
  if (!venue.confirmed || !venue.address) return { confirmed: false, city: venue.city, country: venue.country };
  const mapQuery = entry?.mapQuery ?? [venue.name, venue.address, venue.city, venue.country].filter(Boolean).join(", ");
  return { confirmed: true, name: venue.name, address: venue.address, city: venue.city, country: venue.country, mapQuery };
}

/** Searches in Google Maps and Apple Maps (links only: nothing is loaded from them on our pages). */
export function mapUrls(query: string) {
  const q = encodeURIComponent(query);
  return { google: `https://www.google.com/maps/search/?api=1&query=${q}`, apple: `https://maps.apple.com/?q=${q}` };
}

type IcsLabels = { startsAt: (time: string) => string; timeToConfirm: string };

/**
 * Calendar file of one celebration in `locale`: timed from its start (to its end time when
 * known, else without duration), or the whole day while the time is to be confirmed.
 */
export function celebrationIcs(options: {
  wedding: Wedding;
  /** Address of the wedding, in the event's identifiers. */
  weddingSlug: string;
  celebration: Celebration;
  entry?: ProgrammeEntry;
  locale: string;
  labels: IcsLabels;
  /** Address of the celebration on the programme page. */
  url?: string;
  stamp?: Date;
}) {
  const { wedding, weddingSlug, celebration: c, entry, locale, labels } = options;
  const text = (value: Record<string, string>) => pickText(value, locale, wedding.locales.default);
  const venue = shownVenue(c, entry);
  const start = c.time ? wallTimeToUtc(c.date, c.time, wedding.timeZone) : undefined;
  const end = c.time && entry?.endTime ? wallTimeToUtc(c.date, entry.endTime, wedding.timeZone, entry.endTime < c.time ? 1 : 0) : start;
  const [a, b] = wedding.couple.partners;
  return buildIcs(
    {
      uid: `${c.id}-${c.date}@${weddingSlug}.noces`,
      start,
      end,
      date: c.date,
      summary: `${text(c.title)} · ${a.firstName} & ${b.firstName}`,
      description: [c.time ? labels.startsAt(c.time) : labels.timeToConfirm, ...(entry?.description ? [text(entry.description)] : [])].join("\n"),
      location: [...(venue.confirmed ? [venue.name, venue.address] : []), venue.city, venue.country].filter(Boolean).join(", "),
      url: options.url,
      stamp: options.stamp ?? new Date(),
    },
    `-//Noces//${weddingSlug}//EN`,
  );
}
