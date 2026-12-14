"use server";

import { getDb } from "@noces/core/db";
import { localePath } from "@noces/core/i18n";
import { isWeddingLocale, routing } from "@noces/core/i18n";
import { getAccess } from "@noces/core/server";
import { wedding } from "@noces/wedding";
import { redirect } from "next/navigation";
import { rsvpCelebrations } from "../config";
import { canAnswer } from "../module";
import { parseRsvpForm, type RsvpErrorCode, validateRsvp } from "../rsvp/model";
import { householdOfCode, peopleOf, saveAnswer } from "../rsvp/store";

/** Errors shown by the form: the answer's own, an ended session, or a failed save. */
export type RsvpFormErrors = Record<string, RsvpErrorCode | "session" | "saveFailed">;
export type RsvpFormState = { errors: RsvpFormErrors | null };

/**
 * Sends an answer. Everything is decided again on the server: the session's personal link gives
 * the household (never an id from the browser), its level the celebrations to answer, the
 * invitation the numbers of adults and children; then the answer page with "saved".
 */
export async function submitRsvp(_previous: RsvpFormState, form: FormData): Promise<RsvpFormState> {
  const raw = form.get("locale");
  const locale = isWeddingLocale(raw) ? raw : routing.defaultLocale;
  const access = await getAccess();
  const db = getDb();
  const household = access && canAnswer(access) ? await householdOfCode(db, access.codeId) : null;
  if (!access || !household || !wedding.rsvp) return { errors: { form: "session" } };

  const celebrations = rsvpCelebrations(access.celebrations).map((c) => c.id);
  const people = await peopleOf(db, [household.id]);
  const result = validateRsvp(parseRsvpForm(form, celebrations), {
    celebrations,
    adults: household.adults,
    children: household.children,
    known: people.map((p) => ({ id: p.id, isChild: p.isChild })),
    deadline: wedding.rsvp.deadline,
    timeZone: wedding.timeZone,
    now: new Date(),
  });
  if (!result.ok) return { errors: result.errors };
  try {
    await saveAnswer(db, { householdId: household.id, codeId: access.codeId, locale, celebrations, people: result.people });
  } catch (error) {
    console.error("[noces] answer not saved", error instanceof Error ? error.message : error);
    return { errors: { form: "saveFailed" } };
  }
  redirect(localePath(locale, "/rsvp?saved=1"));
}
