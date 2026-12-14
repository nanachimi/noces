import type { NocesDb } from "@noces/core/db";
import { and, asc, eq, inArray, notInArray, sql } from "drizzle-orm";
import { attendance, guests, households, invitationLinks, rsvpSubmissions } from "../db/schema";
import type { RsvpPerson } from "./model";

/*
 * Answers in the database. The household always comes from the session's personal link
 * (`householdOfCode`), never from an id sent by the browser.
 */

export type Household = typeof households.$inferSelect;
export type HouseholdPerson = typeof guests.$inferSelect & { attending: Record<string, boolean> };

/** Household of a personal link (active or not: the session's code was checked by core). */
export async function householdOfCode(db: NocesDb, codeId: string): Promise<Household | null> {
  const [row] = await db
    .select({ household: households })
    .from(invitationLinks)
    .innerJoin(households, eq(households.id, invitationLinks.householdId))
    .where(eq(invitationLinks.codeId, codeId))
    .limit(1);
  return row?.household ?? null;
}

/** People of households with their answers, in order. */
export async function peopleOf(db: NocesDb, householdIds: string[]): Promise<HouseholdPerson[]> {
  if (householdIds.length === 0) return [];
  const people = await db.select().from(guests).where(inArray(guests.householdId, householdIds)).orderBy(asc(guests.householdId), asc(guests.sortOrder), asc(guests.createdAt));
  if (people.length === 0) return [];
  const answers = await db
    .select()
    .from(attendance)
    .where(
      inArray(
        attendance.guestId,
        people.map((p) => p.id),
      ),
    );
  return people.map((person) => ({
    ...person,
    attending: Object.fromEntries(answers.filter((a) => a.guestId === person.id).map((a) => [a.celebration, a.attending])),
  }));
}

/**
 * Saves a validated answer in one transaction: known people updated, new ones added, people left
 * out removed (children taken off the list), answers of the celebrations asked replaced, the
 * answer kept in the history (`replaced` when an earlier one exists).
 */
export async function saveAnswer(
  db: NocesDb,
  input: { householdId: string; codeId: string; locale: string; celebrations: readonly string[]; people: RsvpPerson[]; now?: Date },
) {
  const now = input.now ?? new Date();
  return db.transaction(async (tx) => {
    const [household] = await tx.select({ id: households.id, answeredAt: households.answeredAt }).from(households).where(eq(households.id, input.householdId)).for("update");
    if (!household) throw new Error("Unknown household");
    const keep: string[] = [];
    for (const [index, person] of input.people.entries()) {
      const values = { firstName: person.firstName, lastName: person.lastName, sortOrder: index, updatedAt: now };
      if (person.id) {
        const [updated] = await tx
          .update(guests)
          .set(values)
          .where(and(eq(guests.id, person.id), eq(guests.householdId, household.id)))
          .returning({ id: guests.id });
        if (!updated) throw new Error("Unknown person");
        keep.push(updated.id);
      } else {
        const [inserted] = await tx
          .insert(guests)
          .values({ ...values, householdId: household.id, isChild: person.isChild })
          .returning({ id: guests.id });
        keep.push(inserted!.id);
      }
    }
    await tx.delete(guests).where(keep.length > 0 ? and(eq(guests.householdId, household.id), notInArray(guests.id, keep)) : eq(guests.householdId, household.id));
    if (keep.length > 0 && input.celebrations.length > 0) {
      await tx.delete(attendance).where(and(inArray(attendance.guestId, keep), inArray(attendance.celebration, [...input.celebrations])));
      await tx.insert(attendance).values(
        input.people.flatMap((person, i) => input.celebrations.map((celebration) => ({ guestId: keep[i]!, celebration, attending: person.attending[celebration] === true }))),
      );
    }
    await tx.update(households).set({ answeredAt: now, locale: input.locale, updatedAt: sql`now()` }).where(eq(households.id, household.id));
    const [submission] = await tx
      .insert(rsvpSubmissions)
      .values({ householdId: household.id, codeId: input.codeId, locale: input.locale, replaced: household.answeredAt !== null, payload: input.people, submittedAt: now })
      .returning({ id: rsvpSubmissions.id, replaced: rsvpSubmissions.replaced });
    return submission!;
  });
}
