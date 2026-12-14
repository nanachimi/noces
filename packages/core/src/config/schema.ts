import { z } from "zod";
import { themeSchema } from "./theme";

/*
 * The configuration of one wedding (one deployment, one database). Everything that differs from
 * one couple to the next lives here, never in the code: names, languages, celebrations, who sees
 * what, deadlines. Validated once at start-up by `defineWedding`.
 */

export const idSchema = z.string().regex(/^[a-z][a-z0-9-]{0,39}$/, "lowercase letters, digits and hyphens, starting with a letter");
/** Languages Noces ships texts for. A wedding picks among them; others need their messages first. */
export const UI_LOCALES = ["fr", "de", "en"] as const;
export type UiLocale = (typeof UI_LOCALES)[number];
const locale = z.enum(UI_LOCALES, { error: `one of ${UI_LOCALES.join(", ")}` });
const id = idSchema;
const isoDate = z.iso.date();
/** A wall-clock time "HH:MM" in the wedding's time zone. */
export const timeSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "a time such as 15:00");
/**
 * A text in every language of the wedding: `{ fr: "…", de: "…" }`. Keys are checked against
 * locales.supported by defineWedding (and by `languageIssues` in modules).
 */
export const localizedSchema = z.record(z.string().regex(/^[a-z]{2}$/), z.string().trim().min(1));
const localized = localizedSchema;

const partner = z.object({
  firstName: z.string().trim().min(1),
  /** Optional: the public site only shows first names unless the couple decides otherwise. */
  lastName: z.string().trim().min(1).optional(),
});

const venue = z.object({
  name: z.string().trim().min(1).optional(),
  city: z.string().trim().min(1),
  country: z.string().trim().min(1),
  /** Street address without the city, e.g. "1 place de l’Hôtel-de-Ville, 74000". */
  address: z.string().trim().min(1).optional(),
  /** Until confirmed, only the city is shown: no address, no map. */
  confirmed: z.boolean().default(false),
});

export const CELEBRATION_KINDS = ["civil", "religious", "traditional", "reception", "other"] as const;

const celebration = z.object({
  id,
  kind: z.enum(CELEBRATION_KINDS),
  title: localized,
  date: isoDate,
  /** Start time "HH:MM" in the wedding's time zone; null while it is to be confirmed (never invented). */
  time: timeSchema.nullable().default(null),
  venue,
  /** Guests answer the RSVP for this celebration. */
  rsvp: z.boolean().default(false),
});

const accessLevel = z.object({
  id,
  label: localized,
  /** Celebrations this level reveals; everything else stays hidden, server-side. */
  celebrations: z.array(id).min(1),
});

export const weddingSchema = z.object({
  /** Short identifier, also the prefix of every cookie (e.g. "camille-sacha"). */
  id,
  couple: z.object({
    partners: z.tuple([partner, partner]),
    /** Initials shown in the monogram, e.g. "C&S"; derived from the first names when absent. */
    monogram: z.string().trim().min(1).max(8).optional(),
  }),
  locales: z.object({
    default: locale,
    supported: z.array(locale).min(1),
  }),
  /** IANA time zone of the celebrations, e.g. "Europe/Paris". */
  timeZone: z.string().min(1),
  celebrations: z.array(celebration).min(1),
  accessLevels: z.array(accessLevel).min(1),
  theme: themeSchema,
  /** Legal notice and privacy page (shown before the code too). */
  legal: z.object({
    /** Who publishes the site, as it should appear (first names and initials are enough). */
    publisher: z.string().trim().min(1),
    /** Contact for the legal notice and data requests. */
    contactEmail: z.email(),
    /** Host of the site, e.g. "Vercel Inc., 440 N Barranca Ave #4133, Covina, CA 91723, USA". */
    hosting: z.string().trim().min(1),
    /** Where the database is, e.g. { fr: "Irlande (Union européenne)", … }. */
    databaseRegion: localized,
    /** Day the guests' data is deleted after the wedding. */
    deletionDate: isoDate,
  }),
  privacy: z
    .object({
      /** Days the access-code attempts are kept (rate limiting), as stated on the privacy page. */
      accessLogRetentionDays: z.number().int().min(1).max(365).default(30),
    })
    .default({ accessLogRetentionDays: 30 }),
  rsvp: z
    .object({
      /** Last day to answer (inclusive, until 23:59 in the wedding's time zone). */
      deadline: isoDate,
      /** People per answer when the invitation does not set its own number. */
      maxGuests: z.number().int().min(1).max(30).default(12),
    })
    .optional(),
});

export type WeddingInput = z.input<typeof weddingSchema>;
export type Wedding = z.output<typeof weddingSchema>;
export type Celebration = Wedding["celebrations"][number];
export type AccessLevel = Wedding["accessLevels"][number];
