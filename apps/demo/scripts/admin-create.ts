/*
 * Back-office accounts, one per person.
 *   pnpm admin:create --email camille@example.com --name "Camille" [--locale de]   create
 *   pnpm admin:create --email camille@example.com --reset                           new password
 *   pnpm admin:create --email camille@example.com --disable | --enable              cut or restore access
 * The password is drawn at random and shown ONCE: hand it over through a safe channel (never in
 * the same message as the back-office address). Database: DATABASE_URL.
 */
import { randomBytes } from "node:crypto";
import { parseArgs } from "node:util";
import { eq } from "drizzle-orm";
import { generatePassword, hashPassword, isAdminLocale, normalizeEmail } from "@noces/core/admin";
import { adminAuditLog, adminUsers, getDb } from "@noces/core/db";
import { wedding } from "../wedding.config";

const { values } = parseArgs({
  options: {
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
const log = (action: string, targetId: string, params: Record<string, string>) =>
  db.insert(adminAuditLog).values({ adminEmail: "pnpm admin:create", action, targetType: "admin", targetId, params });

if (values.disable || values.enable) {
  if (!existing) throw new Error(`No account ${email}`);
  await db.update(adminUsers).set({ active: values.enable }).where(eq(adminUsers.id, existing.id));
  await log(values.enable ? "admin.enable" : "admin.disable", existing.id, { email });
  console.log(`Account ${email} ${values.enable ? "enabled" : "disabled"}.`);
  process.exit(0);
}

const password = generatePassword(randomBytes);
const passwordHash = await hashPassword(password);
if (existing) {
  if (!values.reset) throw new Error(`The account ${email} already exists (--reset for a new password)`);
  await db.update(adminUsers).set({ passwordHash }).where(eq(adminUsers.id, existing.id));
  await log("admin.reset", existing.id, { email });
} else {
  const name = values.name?.trim();
  if (!name) throw new Error("--name is required for a new account");
  const locale = values.locale ?? wedding.locales.default;
  if (!isAdminLocale(locale)) throw new Error("--locale: fr, de or en");
  const [created] = await db.insert(adminUsers).values({ email, name, passwordHash, locale }).returning({ id: adminUsers.id });
  await log("admin.create", created!.id, { name, email });
}
console.log(`Account ${email} ready. Password (shown once):\n\n  ${password}\n`);
process.exit(0);
