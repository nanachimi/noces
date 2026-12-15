import { encryptCode, hashCode, linkPath } from "@noces/core/access";
import { hashPassword } from "@noces/core/admin";
import { accessCodeEntries, accessCodes, accessLog, adminAuditLog, adminLoginLog, adminUsers, weddingMembers, weddings, withWedding } from "@noces/core/db";
import { households } from "@noces/guests/db";
import { createInvitation, type InvitationInput } from "@noces/guests/invitations";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import { E2E } from "./fixtures";
import { startHostProxy } from "./host-proxy";

const invitation = (over: Partial<InvitationInput> & Pick<InvitationInput, "name" | "level" | "locale">): InvitationInput => ({
  adultNames: [],
  childNames: [],
  adults: 1,
  children: 0,
  email: null,
  phone: null,
  notes: null,
  ...over,
});

/**
 * Test data, once the server is up (e2e/prepare.ts migrated and imported the weddings): tables
 * emptied, known codes, accounts and invitations in each wedding; then the host proxy.
 */
export default async function globalSetup() {
  process.env.SESSION_SECRET = E2E.sessionSecret;
  const client = postgres(E2E.databaseUrl, { max: 1, onnotice: () => {} });
  try {
    const db = drizzle(client);
    const idOf = async (slug: string) => (await db.select({ id: weddings.id }).from(weddings).where(eq(weddings.slug, slug)))[0]!.id;
    const camille = await idOf("camille-sacha");
    const noa = await idOf("noa-eli");

    // Platform: accounts and who manages which wedding (the database user owns the tables).
    await db.delete(adminLoginLog);
    await db.delete(adminUsers);
    const account = async (email: string, name: string, locale: string) =>
      (await db.insert(adminUsers).values({ email, name, passwordHash: await hashPassword(E2E.adminPassword), locale }).returning({ id: adminUsers.id }))[0]!.id;
    const members = [
      { weddingId: camille, adminId: await account(E2E.adminEmail, "Admin Essai", "fr") },
      ...(await Promise.all(E2E.projects.map(async (project) => ({ weddingId: camille, adminId: await account(E2E.adminDeEmail(project), "Konto Deutsch", "de") })))),
      { weddingId: noa, adminId: await account(E2E.otherAdminEmail, "Noa Essai", "en") },
    ];
    await db.insert(weddingMembers).values(members);

    // Each wedding's own rows, written as the wedding (row-level security).
    for (const weddingId of [camille, noa]) {
      await withWedding(db, weddingId, async (tx) => {
        for (const table of [accessLog, accessCodeEntries, households, accessCodes, adminAuditLog]) await tx.delete(table);
      });
    }
    await withWedding(db, camille, async (tx) =>
      tx.insert(accessCodes).values([
        { label: "E2E", level: "everyone", codeHash: await hashCode(E2E.code), codeCipher: encryptCode(E2E.code), isTest: true },
        { label: "E2E Cérémonie", level: "ceremony-only", codeHash: await hashCode(E2E.ceremonyCode), isTest: true },
        { label: "Famille E2E", level: "everyone", codeHash: await hashCode(E2E.namedCode) },
      ]),
    );
    await withWedding(db, noa, async (tx) => tx.insert(accessCodes).values({ label: "E2E Noa", level: "guests", codeHash: await hashCode(E2E.otherCode), isTest: true }));

    // Invitations with their personal link, one set per Playwright project (answers change them).
    const links: Record<string, Record<string, string>> = {};
    for (const project of E2E.projects) {
      const family = await withWedding(db, camille, (tx) =>
        createInvitation(tx, invitation({ name: `Famille Essai ${project}`, level: "everyone", locale: "fr", adultNames: ["Camille Essai"], adults: 2, children: 1 })),
      );
      const ceremony = await withWedding(db, camille, (tx) =>
        createInvitation(tx, invitation({ name: `Cérémonie Essai ${project}`, level: "ceremony-only", locale: "de", adultNames: ["Dominique Essai"] })),
      );
      links[project] = { family: linkPath(family.codeId), ceremony: linkPath(ceremony.codeId) };
    }
    // Workers inherit the environment of the global setup.
    process.env.E2E_LINKS = JSON.stringify(links);
  } finally {
    await client.end();
  }
  const proxy = await startHostProxy(E2E.proxyPort, { host: "127.0.0.1", port: E2E.port });
  return () => new Promise<void>((resolve) => proxy.close(() => resolve()));
}
