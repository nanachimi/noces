import { and, desc, eq } from "drizzle-orm";
import type { NocesDb } from "../db/client";
import { accessCodeEntries, accessCodes } from "../db/schema";
import { cleanName } from "./names";

/*
 * Entries with a collective code: unless it is a test code, the person gives a first and last
 * name after the code; they are listed on the code's page and in the back-office journal.
 */

/** Does the checked code ask for a name? An active collective code that is not a test code. */
export async function codeNeedsName(db: NocesDb, codeId: string) {
  const [code] = await db
    .select({ isTest: accessCodes.isTest })
    .from(accessCodes)
    .where(and(eq(accessCodes.id, codeId), eq(accessCodes.kind, "collective")));
  return code ? !code.isTest : false;
}

/** Still usable when the name is given (deactivated in the meantime: refused). */
export async function codeStillActive(db: NocesDb, codeId: string) {
  const [code] = await db.select({ active: accessCodes.active }).from(accessCodes).where(eq(accessCodes.id, codeId));
  return code?.active ?? false;
}

export async function recordCodeEntry(db: NocesDb, codeId: string, guest: { firstName: unknown; lastName: unknown }, locale: string) {
  const firstName = cleanName(guest.firstName);
  const lastName = cleanName(guest.lastName);
  if (!firstName || !lastName) return false;
  await db.insert(accessCodeEntries).values({ codeId, firstName, lastName, locale });
  return true;
}

export async function listCodeEntries(db: NocesDb, codeId: string) {
  return db.select().from(accessCodeEntries).where(eq(accessCodeEntries.codeId, codeId)).orderBy(desc(accessCodeEntries.enteredAt));
}
