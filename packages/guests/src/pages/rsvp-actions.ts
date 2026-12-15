"use server";

import { localePath } from "@noces/core/i18n";
import { actionLocale, getAccess, weddingDb } from "@noces/core/server";
import { redirect } from "next/navigation";
import { rsvpCelebrations } from "../config";
import { canAnswer } from "../module";
import { parseRsvpForm, type RsvpErrorCode, validateRsvp } from "../rsvp/model";
import { householdOfCode, peopleOf, saveAnswer } from "../rsvp/store";
import { guestsSite } from "../server";

/** Errors shown by the form: the answer's own, an ended session, or a failed save. */
export type RsvpFormErrors = Record<string, RsvpErrorCode | "session" | "saveFailed">;
export type RsvpFormState = { errors: RsvpFormErrors | null };

/**
 * Sends an answer. Everything is decided again on the server: the session's personal link gives
 * the household (never an id from the browser), its level the celebrations to answer, the
 * invitation the numbers of adults and children; then the answer page with "saved".
 */
export async function submitRsvp(_previous: RsvpFormState, form: FormData): Promise<RsvpFormState> {
  const locale = await actionLocale(form.get("locale"));
  const { wedding } = await guestsSite();
  const access = await getAccess();
  const household = access && canAnswer(access) ? await weddingDb((db) => householdOfCode(db, access.codeId)) : null;
  if (!access || !household || !wedding.rsvp) return { errors: { form: "session" } };

  const celebrations = rsvpCelebrations(access.celebrations).map((c) => c.id);
  const people = await weddingDb((db) => peopleOf(db, [household.id]));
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
    const people = result.people;
    await weddingDb((db) => saveAnswer(db, { householdId: household.id, codeId: access.codeId, locale, celebrations, people }));
  } catch (error) {
    console.error("[noces] answer not saved", error instanceof Error ? error.message : error);
    return { errors: { form: "saveFailed" } };
  }
  redirect(localePath(locale, "/rsvp?saved=1"));
}
