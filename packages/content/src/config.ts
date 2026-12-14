import { type Celebration, idSchema, languageIssues, localizedSchema, timeSchema, type Wedding, WeddingConfigError } from "@noces/core/config";
import { z } from "zod";

/*
 * The content of one wedding: home, programme details, practical information, contacts, FAQ,
 * gallery and story. Written by the couple next to wedding.config.ts (often in content/*.ts files
 * imported there), validated once at start-up against the wedding by `defineContent`.
 *
 * Visibility: anything with `celebrations` is shown only to sessions whose access level reveals at
 * least one of those celebrations (decided on the server); without it, to every session.
 * Never invented: a missing time, address or text is simply not shown, or "to be confirmed".
 */

const localized = localizedSchema;
/** Shown only to sessions that see at least one of these celebrations. */
const celebrations = z.array(idSchema).min(1).optional();

/** A picture of the app's private/ folder (never public), path relative to it: "gallery/lake.jpg". */
export const privateFileSchema = z
  .string()
  .regex(/^[\w-]+(\/[\w-]+)*\.(jpe?g|png|webp)$/i, "a JPEG, PNG or WebP file inside private/, e.g. gallery/lake.jpg");

const photo = z.object({
  file: privateFileSchema,
  /** Text alternative, in every language: never a photo without one. */
  alt: localized,
  /** Framing when the photo is cropped, CSS object-position ("50% 30%"). */
  position: z
    .string()
    .regex(/^\d{1,3}% \d{1,3}%$/, 'two percentages, e.g. "50% 30%"')
    .optional(),
});
export type Photo = z.infer<typeof photo>;

/** A page of this site ("/info#parking") or an https address. */
const href = z.union([z.string().regex(/^\/[\w/-]*(#[\w-]+)?$/, 'a path of this site, e.g. "/info#parking"'), z.url({ protocol: /^https$/ })]);
const phone = z.string().regex(/^\+[1-9]\d{6,14}$/, "an international number, e.g. +33612345678");

/** Building blocks of the texts of the info sections, the FAQ answers and the story. */
const block = z.discriminatedUnion("type", [
  z.object({ type: z.literal("paragraph"), /** Bold start of the paragraph. */ lead: localized.optional(), text: localized }),
  z.object({ type: z.literal("list"), items: z.array(z.object({ lead: localized.optional(), text: localized })).min(1) }),
  z.object({ type: z.literal("quote"), text: localized, by: localized.optional() }),
  z.object({
    type: z.literal("place"),
    /** Proper name, written once ("Hôtel du Lac"). */
    name: z.string().trim().min(1),
    address: z.string().trim().min(1).optional(),
    /** Search for the map links when more precise than the address (plus code, coordinates). */
    mapQuery: z.string().trim().min(1).optional(),
    url: z.url({ protocol: /^https$/ }).optional(),
    phone: phone.optional(),
    note: localized.optional(),
  }),
  photo.extend({ type: z.literal("photo"), caption: localized.optional() }),
  z.object({ type: z.literal("link"), href, label: localized }),
  z.object({ type: z.literal("divider") }),
]);
export type Block = z.infer<typeof block>;
const blocks = z.array(block).min(1);

const step = z.object({
  /** Only when known: never invented. */
  time: timeSchema.optional(),
  title: localized,
  text: localized.optional(),
});

const programmeEntry = z.object({
  description: localized.optional(),
  /** End time, for the calendar file; without it the event has no duration. */
  endTime: timeSchema.optional(),
  /** Steps of the day, in order. */
  steps: z.array(step).default([]),
  dressCode: localized.optional(),
  /** Search for the map links when more precise than the address. */
  mapQuery: z.string().trim().min(1).optional(),
});
export type ProgrammeEntry = z.infer<typeof programmeEntry>;

const contact = z
  .object({
    name: z.string().trim().min(1),
    /** "Witness", "Organisation"… */
    role: localized.optional(),
    phone: phone.optional(),
    /** The number also answers on WhatsApp: a "WhatsApp" link next to "Call". */
    whatsapp: z.boolean().default(false),
    email: z.email().optional(),
    celebrations,
  })
  .refine((c) => c.phone || c.email, "a phone number or an e-mail address")
  .refine((c) => !c.whatsapp || c.phone, { message: "whatsapp needs a phone number", path: ["whatsapp"] });
export type Contact = z.infer<typeof contact>;

const infoSection = z.object({
  /** Anchor of the section (/info#parking). */
  id: idSchema,
  title: localized,
  celebrations,
  blocks,
});

const faqItem = z.object({ id: idSchema, question: localized, answer: blocks, celebrations, /** Open on arrival. */ open: z.boolean().default(false) });
const faqSection = z.object({ id: idSchema, title: localized, celebrations, items: z.array(faqItem).min(1) });

export const contentSchema = z.object({
  home: z
    .object({
      intro: localized.optional(),
      cover: photo.optional(),
    })
    .default({}),
  programme: z
    .object({
      intro: localized.optional(),
      /** Details per celebration id (the celebrations themselves are in wedding.config.ts). */
      celebrations: z.record(idSchema, programmeEntry).default({}),
    })
    .optional(),
  info: z
    .object({
      intro: localized.optional(),
      /** "Getting there": the venue of every celebration the session sees (address and maps once confirmed). */
      venues: z.boolean().default(true),
      sections: z.array(infoSection).default([]),
    })
    .optional(),
  /** People guests may reach (shown on the info page). */
  contacts: z.array(contact).default([]),
  faq: z.object({ intro: localized.optional(), sections: z.array(faqSection).min(1) }).optional(),
  gallery: z
    .object({
      intro: localized.optional(),
      /** Photographer, shown under the gallery. */
      credit: z.string().trim().min(1).optional(),
      photos: z.array(photo.extend({ celebrations })).min(1),
    })
    .optional(),
  story: z.object({ title: localized, lead: localized.optional(), cover: photo.optional(), blocks }).optional(),
});

export type ContentInput = z.input<typeof contentSchema>;
export type Content = z.output<typeof contentSchema>;
export type InfoSection = z.infer<typeof infoSection>;
export type FaqSection = z.infer<typeof faqSection>;
export type FaqItem = z.infer<typeof faqItem>;
export type GalleryPhoto = NonNullable<Content["gallery"]>["photos"][number];

const minutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

/** Minutes from the start of the day, continuing past midnight (01:00 after 23:30 is 25:00). */
export function stepMinutes(times: readonly string[]): number[] {
  let offset = 0;
  let previous = -1;
  return times.map((time) => {
    let value = minutes(time) + offset;
    if (value < previous && minutes(time) < 6 * 60) {
      offset += 24 * 60;
      value += 24 * 60;
    }
    previous = value;
    return value;
  });
}

function duplicates(values: string[]) {
  return [...new Set(values.filter((value, i) => values.indexOf(value) !== i))];
}

/** Every `celebrations` list of the content, with its path. */
function celebrationRefs(value: unknown, path: string[] = []): { path: string; ids: string[] }[] {
  if (Array.isArray(value)) return value.flatMap((item, i) => celebrationRefs(item, [...path, String(i)]));
  if (value === null || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, v]) =>
    key === "celebrations" && Array.isArray(v) ? [{ path: [...path, key].join("."), ids: v as string[] }] : celebrationRefs(v, [...path, key]),
  );
}

/** Rules between the content and the wedding: celebration ids, languages, uniqueness, order. */
export function contentIssues(content: Content, wedding: Wedding): string[] {
  const issues: string[] = [];
  const known = new Map<string, Celebration>(wedding.celebrations.map((c) => [c.id, c]));

  for (const { path, ids } of celebrationRefs(content)) {
    for (const id of ids) if (!known.has(id)) issues.push(`content.${path}: unknown celebration "${id}"`);
  }
  for (const [id, entry] of Object.entries(content.programme?.celebrations ?? {})) {
    const celebration = known.get(id);
    if (!celebration) {
      issues.push(`content.programme.celebrations: unknown celebration "${id}"`);
      continue;
    }
    if (entry.endTime && !celebration.time) issues.push(`content.programme.celebrations.${id}.endTime: the celebration has no start time yet`);
    const times = entry.steps.flatMap((s) => (s.time ? [s.time] : []));
    if (stepMinutes(times).some((m, i, all) => i > 0 && m < all[i - 1]!)) issues.push(`content.programme.celebrations.${id}.steps: times must be in order`);
  }

  for (const duplicate of duplicates((content.info?.sections ?? []).map((s) => s.id))) issues.push(`content.info.sections: id "${duplicate}" is used twice`);
  const faqSections = content.faq?.sections ?? [];
  for (const duplicate of duplicates(faqSections.map((s) => s.id))) issues.push(`content.faq.sections: id "${duplicate}" is used twice`);
  for (const duplicate of duplicates(faqSections.flatMap((s) => s.items.map((i) => i.id)))) issues.push(`content.faq: question id "${duplicate}" is used twice`);
  for (const duplicate of duplicates((content.gallery?.photos ?? []).map((p) => p.file))) issues.push(`content.gallery.photos: "${duplicate}" is listed twice`);

  issues.push(...languageIssues(content, wedding.locales.supported, "content"));
  return issues;
}

/**
 * Validates the content of a wedding and returns it with defaults applied. Throws a
 * `WeddingConfigError` listing every problem at once, so a misconfigured site never starts.
 */
export function defineContent(wedding: Wedding, input: ContentInput): Content {
  const parsed = contentSchema.safeParse(input);
  if (!parsed.success) {
    throw new WeddingConfigError(parsed.error.issues.map((issue) => `content.${issue.path.join(".")}: ${issue.message}`));
  }
  const issues = contentIssues(parsed.data, wedding);
  if (issues.length > 0) throw new WeddingConfigError(issues);
  return parsed.data;
}
