import { encryptCode, hashCode } from "@noces/core/access";
import { hashPassword } from "@noces/core/admin";
import { accessCodeEntries, accessCodes, accessLog, adminAuditLog, adminLoginLog, adminUsers, coreMigrations } from "@noces/core/db";
import { migrateWedding } from "@noces/core/db/migrate";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { E2E } from "./fixtures";

/** Test database: migrations applied, tables emptied, known codes. */
export default async function globalSetup() {
  process.env.SESSION_SECRET = E2E.sessionSecret;
  try {
    await migrateWedding(E2E.databaseUrl, [coreMigrations]);
  } catch (error) {
    throw new Error(`Test database unreachable (${E2E.databaseUrl}). Run \`pnpm db:up\` at the repository root.\n${String(error)}`);
  }
  const client = postgres(E2E.databaseUrl, { max: 1, onnotice: () => {} });
  try {
    const db = drizzle(client);
    await db.delete(accessLog);
    await db.delete(accessCodeEntries);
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
  } finally {
    await client.end();
  }
}
