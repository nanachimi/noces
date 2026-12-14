import { createPersonalLink } from "@noces/core/access";
import { accessCodes, type NocesDb } from "@noces/core/db";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { guests, households, invitationLinks } from "../db/schema";
import { RSVP_ACTION } from "../rsvp/model";
import { type HouseholdPerson, peopleOf } from "../rsvp/store";
import { type InvitationInput, splitName } from "./form";

/*
 * Invitations of the back-office: a household and its personal link (an access code of kind
 * "personal", core). No wedding configuration read here: usable by scripts and end-to-end tests.
 */

export { RSVP_ACTION };

const personRows = (householdId: string, input: Pick<InvitationInput, "adultNames" | "childNames">) => [
  ...input.adultNames.map((name, i) => ({ householdId, ...splitName(name), isChild: false, sortOrder: i })),
  ...input.childNames.map((name, i) => ({ householdId, ...splitName(name), isChild: true, sortOrder: input.adultNames.length + i })),
];

const householdValues = (input: InvitationInput) => ({
  name: input.name,
  level: input.level,
  locale: input.locale,
  adults: input.adults,
  children: input.children,
  email: input.email,
  phone: input.phone,
  notes: input.notes,
});

async function newLink(db: NocesDb, householdId: string, input: { name: string; level: string }) {
  const codeId = await createPersonalLink(db, { label: input.name, level: input.level, actions: [RSVP_ACTION] });
  await db.insert(invitationLinks).values({ codeId, householdId });
  return codeId;
}

export async function createInvitation(db: NocesDb, input: InvitationInput) {
  return db.transaction(async (tx) => {
    const [household] = await tx.insert(households).values(householdValues(input)).returning({ id: households.id });
    const people = personRows(household!.id, input);
    if (people.length > 0) await tx.insert(guests).values(people);
    const codeId = await newLink(tx, household!.id, input);
    return { householdId: household!.id, codeId };
  });
}

export type UpdateResult = { ok: true; guestsKept: boolean } | { ok: false; error: "notFound" | "adultsAnswered" | "childrenAnswered" };

/**
 * Updates an invitation. Its people are replaced only until the household answers (the answer
 * holds afterwards); the numbers invited never go below the people of the answer. Level and name
 * also apply to its links.
 */
export async function updateInvitation(db: NocesDb, householdId: string, input: InvitationInput): Promise<UpdateResult> {
  return db.transaction(async (tx) => {
    const [household] = await tx.select({ answeredAt: households.answeredAt }).from(households).where(eq(households.id, householdId)).for("update");
    if (!household) return { ok: false, error: "notFound" };
    const answered = household.answeredAt !== null;
    if (answered) {
      const people = await tx.select({ isChild: guests.isChild }).from(guests).where(eq(guests.householdId, householdId));
      if (people.filter((p) => !p.isChild).length > input.adults) return { ok: false, error: "adultsAnswered" };
      if (people.filter((p) => p.isChild).length > input.children) return { ok: false, error: "childrenAnswered" };
    }
    await tx.update(households).set({ ...householdValues(input), updatedAt: sql`now()` }).where(eq(households.id, householdId));
    if (!answered) {
      await tx.delete(guests).where(eq(guests.householdId, householdId));
      const people = personRows(householdId, input);
      if (people.length > 0) await tx.insert(guests).values(people);
    }
    const codes = tx.select({ id: invitationLinks.codeId }).from(invitationLinks).where(eq(invitationLinks.householdId, householdId));
    await tx.update(accessCodes).set({ label: input.name, level: input.level }).where(inArray(accessCodes.id, codes));
    return { ok: true, guestsKept: answered };
  });
}

/** Deletes an invitation: its household, people, answers and links (their sessions end). */
export async function deleteInvitation(db: NocesDb, householdId: string) {
  return db.transaction(async (tx) => {
    const links = await tx.select({ id: invitationLinks.codeId }).from(invitationLinks).where(eq(invitationLinks.householdId, householdId));
    const [deleted] = await tx.delete(households).where(eq(households.id, householdId)).returning({ name: households.name });
    if (links.length > 0) {
      await tx.delete(accessCodes).where(
        inArray(
          accessCodes.id,
          links.map((l) => l.id),
        ),
      );
    }
    return deleted ?? null;
  });
}

export type InvitationLink = { codeId: string; sentAt: Date | null; useCount: number; firstUsedAt: Date | null; lastUsedAt: Date | null; createdAt: Date };

/** Active links of households (the newest for each). */
async function activeLinks(db: NocesDb, householdIds: string[]) {
  if (householdIds.length === 0) return new Map<string, InvitationLink>();
  const rows = await db
    .select({
      householdId: invitationLinks.householdId,
      codeId: invitationLinks.codeId,
      sentAt: invitationLinks.sentAt,
      useCount: accessCodes.useCount,
      firstUsedAt: accessCodes.firstUsedAt,
      lastUsedAt: accessCodes.lastUsedAt,
      createdAt: invitationLinks.createdAt,
    })
    .from(invitationLinks)
    .innerJoin(accessCodes, eq(accessCodes.id, invitationLinks.codeId))
    .where(and(inArray(invitationLinks.householdId, householdIds), eq(accessCodes.active, true)))
    .orderBy(desc(invitationLinks.createdAt));
  const map = new Map<string, InvitationLink>();
  for (const { householdId, ...link } of rows) if (!map.has(householdId)) map.set(householdId, link);
  return map;
}

/** A new link for a household: the previous one stops working (its sessions end on the next request). */
export async function regenerateLink(db: NocesDb, householdId: string) {
  return db.transaction(async (tx) => {
    const [household] = await tx.select({ name: households.name, level: households.level }).from(households).where(eq(households.id, householdId)).for("update");
    if (!household) return null;
    const codes = tx.select({ id: invitationLinks.codeId }).from(invitationLinks).where(eq(invitationLinks.householdId, householdId));
    await tx.update(accessCodes).set({ active: false }).where(inArray(accessCodes.id, codes));
    return newLink(tx, householdId, household);
  });
}

/** The couple sent the link (WhatsApp, e-mail, by hand). */
export async function markSent(db: NocesDb, codeId: string, now = new Date()) {
  await db.update(invitationLinks).set({ sentAt: now }).where(eq(invitationLinks.codeId, codeId));
}

export type Household = typeof households.$inferSelect;
export type InvitationRow = { household: Household; link: InvitationLink | null; people: HouseholdPerson[] };

/** Every invitation with its active link and its people (with their answers), by name. */
export async function listInvitations(db: NocesDb): Promise<InvitationRow[]> {
  const rows = await db.select().from(households).orderBy(asc(households.name), asc(households.createdAt));
  const ids = rows.map((r) => r.id);
  const [links, people] = await Promise.all([activeLinks(db, ids), peopleOf(db, ids)]);
  return rows.map((household) => ({ household, link: links.get(household.id) ?? null, people: people.filter((p) => p.householdId === household.id) }));
}

export async function getInvitation(db: NocesDb, householdId: string): Promise<InvitationRow | null> {
  const [household] = await db.select().from(households).where(eq(households.id, householdId));
  if (!household) return null;
  const [links, people] = await Promise.all([activeLinks(db, [household.id]), peopleOf(db, [household.id])]);
  return { household, link: links.get(household.id) ?? null, people };
}
