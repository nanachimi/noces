import { encryptCode, hashCode } from "@noces/core/access";
import { hashPassword } from "@noces/core/admin";
import { accessCodeEntries, accessCodes, accessLog, adminAuditLog, adminLoginLog, adminUsers, coreMigrations } from "@noces/core/db";
import { migrateWedding } from "@noces/core/db/migrate";
import { linkPath } from "@noces/core/access";
import { guestsMigrations, households } from "@noces/guests/db";
import { createInvitation } from "@noces/guests/invitations";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { E2E } from "./fixtures";

/** Test database: migrations applied, tables emptied, known codes. */
export default async function globalSetup() {
  process.env.SESSION_SECRET = E2E.sessionSecret;
  try {
    await migrateWedding(E2E.databaseUrl, [coreMigrations, guestsMigrations]);
  } catch (error) {
    throw new Error(`Test database unreachable (${E2E.databaseUrl}). Run \`pnpm db:up\` at the repository root.\n${String(error)}`);
  }
  const client = postgres(E2E.databaseUrl, { max: 1, onnotice: () => {} });
  try {
    const db = drizzle(client);
    await db.delete(accessLog);
    await db.delete(accessCodeEntries);
    await db.delete(households);
    await db.delete(accessCodes);
    await db.insert(accessCodes).values([
      { label: "E2E", level: "everyone", codeHash: await hashCode(E2E.code), codeCipher: encryptCode(E2E.code), isTest: true },
      { label: "E2E Cérémonie", level: "ceremony-only", codeHash: await hashCode(E2E.ceremonyCode), isTest: true },
      { label: "Famille E2E", level: "everyone", codeHash: await hashCode(E2E.namedCode) },
    ]);
    await db.delete(adminAuditLog);
    await db.delete(adminLoginLog);
    await db.delete(adminUsers);
    await db.insert(adminUsers).values([
      { email: E2E.adminEmail, name: "Admin Essai", passwordHash: await hashPassword(E2E.adminPassword), locale: "fr" },
      ...(await Promise.all(
        E2E.projects.map(async (project) => ({ email: E2E.adminDeEmail(project), name: "Konto Deutsch", passwordHash: await hashPassword(E2E.adminPassword), locale: "de" })),
      )),
    ]);
    // Invitations with their personal link, one set per Playwright project (answers change them).
    const links: Record<string, Record<string, string>> = {};
    for (const project of E2E.projects) {
      const family = await createInvitation(db, {
        name: `Famille Essai ${project}`,
        level: "everyone",
        locale: "fr",
        adultNames: ["Camille Essai"],
        childNames: [],
        adults: 2,
        children: 1,
        email: null,
        phone: null,
        notes: null,
      });
      const ceremony = await createInvitation(db, {
        name: `Cérémonie Essai ${project}`,
        level: "ceremony-only",
        locale: "de",
        adultNames: ["Dominique Essai"],
        childNames: [],
        adults: 1,
        children: 0,
        email: null,
        phone: null,
        notes: null,
      });
      links[project] = { family: linkPath(family.codeId), ceremony: linkPath(ceremony.codeId) };
    }
    // Workers inherit the environment of the global setup.
    process.env.E2E_LINKS = JSON.stringify(links);
  } finally {
    await client.end();
  }
}
