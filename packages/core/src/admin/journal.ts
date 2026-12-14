import { desc, eq, lt } from "drizzle-orm";
import type { NocesDb } from "../db/client";
import { accessCodeEntries, accessCodes, adminAuditLog, adminUsers } from "../db/schema";

export type JournalRow =
  | { kind: "admin"; at: Date; author: string | null; action: string; params: Record<string, string | number> }
  | { kind: "entry"; at: Date; name: string; label: string; locale: string };

/**
 * The journal: back-office actions (author's current name, else the e-mail stored with the action)
 * and entries with a collective code, newest first, `limit` at most before `before`.
 */
export async function journalRows(db: NocesDb, { before, limit = 100 }: { before?: Date; limit?: number } = {}): Promise<JournalRow[]> {
  const [actions, entries] = await Promise.all([
    db
      .select({ at: adminAuditLog.createdAt, name: adminUsers.name, email: adminAuditLog.adminEmail, action: adminAuditLog.action, params: adminAuditLog.params })
      .from(adminAuditLog)
      .leftJoin(adminUsers, eq(adminUsers.id, adminAuditLog.adminId))
      .where(before ? lt(adminAuditLog.createdAt, before) : undefined)
      .orderBy(desc(adminAuditLog.createdAt))
      .limit(limit),
    db
      .select({ at: accessCodeEntries.enteredAt, firstName: accessCodeEntries.firstName, lastName: accessCodeEntries.lastName, label: accessCodes.label, locale: accessCodeEntries.locale })
      .from(accessCodeEntries)
      .innerJoin(accessCodes, eq(accessCodes.id, accessCodeEntries.codeId))
      .where(before ? lt(accessCodeEntries.enteredAt, before) : undefined)
      .orderBy(desc(accessCodeEntries.enteredAt))
      .limit(limit),
  ]);
  const rows: JournalRow[] = [
    ...actions.map((a) => ({ kind: "admin" as const, at: a.at, author: a.name ?? a.email, action: a.action, params: a.params })),
    ...entries.map((e) => ({ kind: "entry" as const, at: e.at, name: `${e.firstName} ${e.lastName}`, label: e.label, locale: e.locale })),
  ];
  return rows.sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, limit);
}
