/*
 * Back-office accounts, one per person, and the weddings they manage.
 *   pnpm admin:create --wedding camille-sacha --email camille@example.com --name "Camille" [--locale de]
 *       create the account (or reuse it) and make it a member of the wedding
 *   pnpm admin:create --email camille@example.com --reset                  new password
 *   pnpm admin:create --email camille@example.com --disable | --enable     cut or restore access
 * A new password is drawn at random and shown ONCE: hand it over through a safe channel (never in
 * the same message as the back-office address). Database: DATABASE_URL.
 */
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { and, eq } from "drizzle-orm";
import { generatePassword, hashPassword, isAdminLocale, normalizeEmail } from "@noces/core/admin";
import { adminAuditLog, adminUsers, getDb, weddingMembers, weddings, withWedding } from "@noces/core/db";

const { values } = parseArgs({
  options: {
    wedding: { type: "string" },
    email: { type: "string" },
    name: { type: "string" },
    locale: { type: "string" },
    reset: { type: "boolean", default: false },
    disable: { type: "boolean", default: false },
    enable: { type: "boolean", default: false },
  },
});
if (!values.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) throw new Error("--email is required (a valid address)");
const email = normalizeEmail(values.email);
const db = getDb();
const [existing] = await db.select().from(adminUsers).where(eq(adminUsers.email, email)).limit(1);
const memberships = existing ? await db.select({ weddingId: weddingMembers.weddingId }).from(weddingMembers).where(eq(weddingMembers.adminId, existing.id)) : [];
/** Recorded in the journal of every wedding the account manages (or the one given). */
const log = async (weddingIds: string[], action: string, targetId: string, params: Record<string, string>) => {
  for (const weddingId of weddingIds) {
    await withWedding(db, weddingId, (tx) => tx.insert(adminAuditLog).values({ adminEmail: "pnpm admin:create", action, targetType: "admin", targetId, params }));
  }
};

if (values.disable || values.enable) {
  if (!existing) throw new Error(`No account ${email}`);
  await db.update(adminUsers).set({ active: values.enable }).where(eq(adminUsers.id, existing.id));
  await log(memberships.map((m) => m.weddingId), values.enable ? "admin.enable" : "admin.disable", existing.id, { email });
  console.log(`Account ${email} ${values.enable ? "enabled" : "disabled"}.`);
  process.exit(0);
}

if (values.reset) {
  if (!existing) throw new Error(`No account ${email}`);
  const password = generatePassword(randomBytes);
  await db.update(adminUsers).set({ passwordHash: await hashPassword(password) }).where(eq(adminUsers.id, existing.id));
  await log(memberships.map((m) => m.weddingId), "admin.reset", existing.id, { email });
  console.log(`Account ${email}: new password (shown once):\n\n  ${password}\n`);
  process.exit(0);
}

if (!values.wedding) throw new Error("--wedding is required: the address of the wedding (e.g. camille-sacha)");
const [wedding] = await db.select({ id: weddings.id }).from(weddings).where(eq(weddings.slug, values.wedding)).limit(1);
if (!wedding) throw new Error(`No wedding at the address "${values.wedding}" (pnpm wedding:import first)`);
let password: string | null = null;
let accountId = existing?.id;
if (!accountId) {
  const name = values.name?.trim();
  if (!name) throw new Error("--name is required for a new account");
  const locale = values.locale ?? "fr";
  if (!isAdminLocale(locale)) throw new Error("--locale: fr, de or en");
  password = generatePassword(randomBytes);
  accountId = (await db.insert(adminUsers).values({ email, name, passwordHash: await hashPassword(password), locale }).returning({ id: adminUsers.id }))[0]!.id;
  await log([wedding.id], "admin.create", accountId, { name, email });
}
const [member] = await db.select().from(weddingMembers).where(and(eq(weddingMembers.adminId, accountId), eq(weddingMembers.weddingId, wedding.id)));
if (!member) await db.insert(weddingMembers).values({ weddingId: wedding.id, adminId: accountId });
console.log(
  password
    ? `Account ${email} ready for ${values.wedding}. Password (shown once):\n\n  ${password}\n`
    : `Account ${email} ${member ? "already manages" : "now manages"} ${values.wedding} (same password).`,
);
process.exit(0);
