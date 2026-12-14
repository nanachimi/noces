/*
 * The answer to an invitation: who comes to which celebration. Pure functions without server
 * import: the form reuses the limits, the server validates everything again (it never trusts the
 * browser). Only the celebrations of the household's access level that ask for an RSVP are asked.
 */

/** Action of the personal links of invitations (access code `actions`): answering the RSVP. */
export const RSVP_ACTION = "rsvp";

export const RSVP_LIMITS = {
  /** First or last name. */
  name: 60,
  /** Adults plus children of one invitation (technical ceiling). */
  people: 30,
} as const;

/** A row of the form, as sent: answers "yes", "no" or "" per celebration id. */
export type RsvpRow = {
  /** A person already known (named by the couple or by an earlier answer); "" for a new one. */
  id: string;
  firstName: string;
  lastName: string;
  isChild: boolean;
  attending: Record<string, string>;
};

/** A person of a valid answer. */
export type RsvpPerson = { id: string | null; firstName: string; lastName: string; isChild: boolean; attending: Record<string, boolean> };

export type RsvpErrorCode =
  | "required"
  | "tooLong"
  /** No "yes" or "no" for a celebration. */
  | "answer"
  | "tooManyAdults"
  | "tooManyChildren"
  /** Nobody in the answer. */
  | "empty"
  /** Unreadable answer (unknown person, duplicate): reload the page. */
  | "invalid"
  /** The deadline has passed. */
  | "closed";

/** Errors by path: "form", "people.<row>.firstName", "people.<row>.lastName", "people.<row>.<celebration id>". */
export type RsvpErrors = Record<string, RsvpErrorCode>;

export type RsvpContext = {
  /** Celebrations to answer, in order. */
  celebrations: readonly string[];
  /** Adults and children invited (names known or not). */
  adults: number;
  children: number;
  /** People of the household already known: the only ids accepted; whether a child is theirs to keep. */
  known: readonly { id: string; isChild: boolean }[];
  /** Last day to answer, "YYYY-MM-DD", included until midnight in the wedding's time zone. */
  deadline: string;
  timeZone: string;
  now: Date;
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Day of `now` in a time zone, "YYYY-MM-DD". */
export function dayIn(timeZone: string, now: Date) {
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export const rsvpClosed = (deadline: string, timeZone: string, now: Date) => dayIn(timeZone, now) > deadline;

/** A name typed by a guest: no control characters, single spaces, trimmed. */
export function cleanPersonName(value: unknown) {
  return typeof value === "string" ? value.replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim() : "";
}

/** Rows of the form "p.<row>.<field>" (at most RSVP_LIMITS.people + a few, extra rows ignored). */
export function parseRsvpForm(form: FormData, celebrations: readonly string[]): RsvpRow[] {
  const indexes = new Set<number>();
  for (const key of form.keys()) {
    const match = /^p\.(\d{1,2})\./.exec(key);
    if (match) indexes.add(Number(match[1]));
  }
  const text = (key: string) => {
    const value = form.get(key);
    return typeof value === "string" ? value : "";
  };
  return [...indexes]
    .sort((a, b) => a - b)
    .slice(0, RSVP_LIMITS.people + 5)
    .map((i) => ({
      id: text(`p.${i}.id`),
      firstName: text(`p.${i}.firstName`),
      lastName: text(`p.${i}.lastName`),
      isChild: text(`p.${i}.child`) === "1",
      attending: Object.fromEntries(celebrations.map((c) => [c, text(`p.${i}.at.${c}`)])),
    }));
}

/**
 * Checks an answer:
 * - the deadline has not passed;
 * - a row with no known person, no name and no answer is an unused line: ignored;
 * - every other row has a first name (last name optional), names of RSVP_LIMITS.name at most,
 *   and "yes" or "no" for every celebration asked;
 * - no more adults or children than invited, at least one person;
 * - ids only those of the household, each once; a known person keeps being an adult or a child.
 * Paths of errors use the row's position in the form.
 */
export function validateRsvp(rows: readonly RsvpRow[], ctx: RsvpContext): { ok: true; people: RsvpPerson[] } | { ok: false; errors: RsvpErrors } {
  if (rsvpClosed(ctx.deadline, ctx.timeZone, ctx.now)) return { ok: false, errors: { form: "closed" } };
  const errors: RsvpErrors = {};
  const people: RsvpPerson[] = [];
  const seen = new Set<string>();

  rows.forEach((row, i) => {
    const at = `people.${i}`;
    const firstName = cleanPersonName(row.firstName);
    const lastName = cleanPersonName(row.lastName);
    const answers = ctx.celebrations.map((c) => row.attending[c] ?? "");
    const id = row.id.trim();
    if (!id && !firstName && !lastName && answers.every((a) => a === "")) return;
    const known = id ? ctx.known.find((k) => k.id === id) : undefined;
    if (id) {
      if (!UUID.test(id) || !known || seen.has(id)) errors.form = "invalid";
      seen.add(id);
    }
    if (!firstName) errors[`${at}.firstName`] = "required";
    else if (firstName.length > RSVP_LIMITS.name) errors[`${at}.firstName`] = "tooLong";
    if (lastName.length > RSVP_LIMITS.name) errors[`${at}.lastName`] = "tooLong";
    ctx.celebrations.forEach((c, k) => {
      if (answers[k] !== "yes" && answers[k] !== "no") errors[`${at}.${c}`] = "answer";
    });
    people.push({
      id: id || null,
      firstName,
      lastName,
      // A known person stays an adult or a child as the couple or the first answer set it.
      isChild: known ? known.isChild : row.isChild,
      attending: Object.fromEntries(ctx.celebrations.map((c, k) => [c, answers[k] === "yes"])),
    });
  });

  if (people.length === 0) errors.form ??= "empty";
  if (people.filter((p) => !p.isChild).length > ctx.adults) errors.form ??= "tooManyAdults";
  if (people.filter((p) => p.isChild).length > ctx.children) errors.form ??= "tooManyChildren";
  return Object.keys(errors).length > 0 ? { ok: false, errors } : { ok: true, people };
}
