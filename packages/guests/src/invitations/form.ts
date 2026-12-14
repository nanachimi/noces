import { RSVP_LIMITS } from "../rsvp/model";

/*
 * The back-office invitation form, checked on the server: who the invitation is for, its access
 * level and language, the adults and children invited (names known or not), how to reach the
 * household. Errors are keys of the back-office texts (`invitations.error.<key>`).
 */

export type InvitationInput = {
  name: string;
  level: string;
  locale: string;
  /** Names known, one person per entry ("Camille Martin"). */
  adultNames: string[];
  childNames: string[];
  /** Adults and children invited, at least as many as the names known. */
  adults: number;
  children: number;
  email: string | null;
  /** WhatsApp number, "+<digits>". */
  phone: string | null;
  notes: string | null;
};

export type InvitationField = "name" | "level" | "locale" | "adults" | "children" | "email" | "phone" | "notes";
export type InvitationErrors = Partial<Record<InvitationField, string>>;

export const INVITATION_LIMITS = { name: 120, notes: 1000 } as const;

/** "00 237 6 99 …" or "+33 6 12…" → "+3361…"; null if it is not an international number. */
export function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim().replace(/^00/, "+");
  if (!trimmed.startsWith("+") || /[^\d\s().+-]/.test(trimmed)) return null;
  const digits = trimmed.replace(/\D/g, "");
  return digits.length >= 8 && digits.length <= 15 && !digits.startsWith("0") ? `+${digits}` : null;
}

/** "Camille Martin" → first name "Camille", last name "Martin"; the first word is the first name. */
export function splitName(full: string) {
  const clean = full.replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim();
  const space = clean.indexOf(" ");
  return space === -1 ? { firstName: clean, lastName: "" } : { firstName: clean.slice(0, space), lastName: clean.slice(space + 1) };
}

const text = (form: FormData, key: string) => {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
};
const lines = (value: string) =>
  value
    .split(/\r?\n/)
    .map((line) => line.replace(/\s+/g, " ").trim())
    .filter(Boolean);
/** Empty: as many as the names; else a whole number (NaN when it is not one). */
const count = (value: string, names: number) => (value === "" ? names : /^\d{1,3}$/.test(value) ? Number(value) : Number.NaN);
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function parseInvitationForm(
  form: FormData,
  options: { levels: readonly string[]; locales: readonly string[]; maxPeople: number },
): { ok: true; data: InvitationInput } | { ok: false; errors: InvitationErrors } {
  const errors: InvitationErrors = {};
  const name = text(form, "name").replace(/\s+/g, " ");
  const level = text(form, "level");
  const locale = text(form, "locale");
  const adultNames = lines(text(form, "adultNames"));
  const childNames = lines(text(form, "childNames"));
  const adults = count(text(form, "adults"), Math.max(adultNames.length, 1));
  const children = count(text(form, "children"), childNames.length);
  const email = text(form, "email").toLowerCase() || null;
  const rawPhone = text(form, "phone");
  const phone = rawPhone ? normalizePhone(rawPhone) : null;
  const notes = text(form, "notes") || null;

  if (name.length < 2) errors.name = "name";
  else if (name.length > INVITATION_LIMITS.name) errors.name = "nameLong";
  if (!options.levels.includes(level)) errors.level = "level";
  if (!options.locales.includes(locale)) errors.locale = "locale";
  if (!Number.isInteger(adults) || adults < 1) errors.adults = "adults";
  else if (adults < adultNames.length) errors.adults = "adultsFewer";
  if (!Number.isInteger(children) || children < 0) errors.children = "children";
  else if (children < childNames.length) errors.children = "childrenFewer";
  if (!errors.adults && !errors.children && adults + children > Math.min(options.maxPeople, RSVP_LIMITS.people)) errors.adults = "tooMany";
  if ([...adultNames, ...childNames].some((n) => n.length > RSVP_LIMITS.name * 2)) errors.adults ??= "personLong";
  if (email && (!EMAIL.test(email) || email.length > 200)) errors.email = "email";
  if (rawPhone && !phone) errors.phone = "phone";
  if (notes && notes.length > INVITATION_LIMITS.notes) errors.notes = "notes";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, data: { name, level, locale, adultNames, childNames, adults, children, email, phone, notes } };
}
