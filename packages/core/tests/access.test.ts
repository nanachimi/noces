import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  codeNeedsName,
  cookieName,
  cookieSecure,
  createPendingToken,
  createPersonalLink,
  createSessionToken,
  decryptCode,
  encryptCode,
  findPersonalLink,
  hashCode,
  hashIp,
  LINK_TOKEN_PATTERN,
  linkPath,
  linkToken,
  listCodeEntries,
  normalizeCode,
  recordCodeEntry,
  recordLinkUse,
  verifyAccessCode,
  verifyPendingToken,
  verifySessionToken,
} from "../src/access";
import { accessCodeEntries, accessCodes, accessLog } from "../src/db";
import { isPublicPathname } from "../src/i18n/pathnames";
import { testDb } from "./db";

let ctx: Awaited<ReturnType<typeof testDb>>;
beforeAll(async () => {
  ctx = await testDb();
});
afterAll(() => ctx.close());
beforeEach(async () => {
  await ctx.db.delete(accessCodeEntries);
  await ctx.db.delete(accessLog);
  await ctx.db.delete(accessCodes);
});

const RETENTION = 30;
const ip = hashIp("203.0.113.7");
const addCode = async (code: string, values: Partial<typeof accessCodes.$inferInsert> = {}) =>
  (await ctx.db.insert(accessCodes).values({ label: code, level: "all", codeHash: await hashCode(code), ...values }).returning())[0]!;

describe("codes", () => {
  it("ignore case and spaces", () => {
    expect(normalizeCode(" cs 2028 ")).toBe("CS2028");
  });

  it("encrypted copy for the back-office, unreadable with another secret", () => {
    const sealed = encryptCode("Lac 2028");
    expect(decryptCode(sealed)).toBe("Lac 2028");
    expect(decryptCode("not.a.cipher")).toBeNull();
    const saved = process.env.SESSION_SECRET;
    process.env.SESSION_SECRET = "another-secret-0123456789-0123456789-01";
    expect(decryptCode(sealed)).toBeNull();
    process.env.SESSION_SECRET = saved;
  });
});

describe("verifyAccessCode", () => {
  it("grants the code's level and counts the use", async () => {
    const code = await addCode("LAC-2028", { level: "party" });
    expect(await verifyAccessCode(ctx.db, { code: "lac-2028", ipHash: ip, retentionDays: RETENTION })).toEqual({ ok: true, codeId: code.id, level: "party" });
    const [row] = await ctx.db.select().from(accessCodes).where(eq(accessCodes.id, code.id));
    expect(row).toMatchObject({ useCount: 1 });
    expect(row?.firstUsedAt).not.toBeNull();
  });

  it("refuses inactive, expired and exhausted codes with the same answer", async () => {
    await addCode("INACTIF-1", { active: false });
    await addCode("EXPIRE-22", { expiresAt: new Date("2020-01-01") });
    await addCode("EPUISE-33", { maxUses: 1, useCount: 1 });
    for (const code of ["INACTIF-1", "EXPIRE-22", "EPUISE-33", "INCONNU-4"]) {
      expect(await verifyAccessCode(ctx.db, { code, ipHash: hashIp(code), retentionDays: RETENTION })).toEqual({ ok: false, reason: "invalid" });
    }
  });

  it("rate limits an IP after 5 failures in 15 minutes, even with a good code", async () => {
    await addCode("BON-CODE-1");
    const now = new Date("2028-01-01T12:00:00Z");
    for (let i = 0; i < 5; i++) await verifyAccessCode(ctx.db, { code: "faux", ipHash: ip, now, retentionDays: RETENTION });
    expect(await verifyAccessCode(ctx.db, { code: "BON-CODE-1", ipHash: ip, now, retentionDays: RETENTION })).toEqual({ ok: false, reason: "rate_limited" });
    const later = new Date(now.getTime() + 16 * 60 * 1000);
    expect(await verifyAccessCode(ctx.db, { code: "BON-CODE-1", ipHash: ip, now: later, retentionDays: RETENTION })).toMatchObject({ ok: true });
  });

  it("purges attempts older than the retention period", async () => {
    await ctx.db.insert(accessLog).values({ ipHash: ip, success: false, attemptedAt: new Date("2027-01-01") });
    await verifyAccessCode(ctx.db, { code: "x", ipHash: ip, now: new Date("2028-01-01"), retentionDays: RETENTION });
    expect(await ctx.db.select().from(accessLog)).toHaveLength(1);
  });
});

describe("sessions", () => {
  const session = { weddingId: "test-wedding", levels: ["all", "party"] };

  it("a token opens its level, only for its wedding and an existing level", async () => {
    const token = await createSessionToken({ codeId: "c1", level: "party" }, session);
    expect(await verifySessionToken(token, session)).toEqual({ codeId: "c1", level: "party" });
    expect(await verifySessionToken(token, { ...session, weddingId: "other" })).toBeNull();
    expect(await verifySessionToken(token, { ...session, levels: ["all"] })).toBeNull();
    expect(await verifySessionToken(undefined, session)).toBeNull();
  });

  it("a pending token is never a session, nor the reverse; both expire", async () => {
    const pending = await createPendingToken({ codeId: "c1", level: "all" }, session);
    expect(await verifySessionToken(pending, session)).toBeNull();
    expect(await verifyPendingToken(pending, session)).toEqual({ codeId: "c1", level: "all" });
    expect(await verifyPendingToken(pending, session, new Date(Date.now() + 16 * 60 * 1000))).toBeNull();
  });

  it("cookie names are those of Noces (each wedding has its own address); Secure in production, except the e2e server, never on Vercel", () => {
    expect(cookieName("session")).toBe("noces_session");
    expect(cookieSecure({ NODE_ENV: "production" })).toBe(true);
    expect(cookieSecure({ NODE_ENV: "production", NOCES_ALLOW_INSECURE_COOKIE: "1" })).toBe(false);
    expect(cookieSecure({ NODE_ENV: "production", NOCES_ALLOW_INSECURE_COOKIE: "1", VERCEL: "1" })).toBe(true);
    expect(cookieSecure({ NODE_ENV: "development" })).toBe(false);
  });
});

describe("entries after a collective code", () => {
  it("names asked unless test code; cleaned before storage", async () => {
    const real = await addCode("FAMILLE-28");
    const test = await addCode("TEST-2028", { isTest: true });
    expect(await codeNeedsName(ctx.db, real.id)).toBe(true);
    expect(await codeNeedsName(ctx.db, test.id)).toBe(false);
    expect(await recordCodeEntry(ctx.db, real.id, { firstName: "  Léa ", lastName: "Martin\u0000" }, "fr")).toBe(true);
    expect(await recordCodeEntry(ctx.db, real.id, { firstName: " ", lastName: "Martin" }, "fr")).toBe(false);
    expect((await listCodeEntries(ctx.db, real.id)).map((e) => [e.firstName, e.lastName, e.locale])).toEqual([["Léa", "Martin", "fr"]]);
  });
});

describe("personal links", () => {
  it("a token derived from the code id, found while the code is active, never typed as a code", async () => {
    const id = await createPersonalLink(ctx.db, { label: "Famille Martin", level: "everyone", actions: ["rsvp"] });
    const token = linkToken(id);
    expect(token).toMatch(LINK_TOKEN_PATTERN);
    expect(linkToken(id)).toBe(token);
    expect(linkPath(id)).toBe(`/i/${token}`);
    const [row] = await ctx.db.select().from(accessCodes).where(eq(accessCodes.id, id));
    // Only a hash of the token is stored.
    expect(JSON.stringify(row)).not.toContain(token);
    expect(await findPersonalLink(ctx.db, token)).toEqual({ id, label: "Famille Martin", level: "everyone", actions: ["rsvp"] });
    expect(await findPersonalLink(ctx.db, `${token.slice(0, -1)}${token.endsWith("A") ? "B" : "A"}`)).toBeNull();
    expect(await findPersonalLink(ctx.db, "not-a-token")).toBeNull();
    expect((await verifyAccessCode(ctx.db, { code: token, ipHash: "links", retentionDays: 30 })).ok).toBe(false);

    await recordLinkUse(ctx.db, id);
    await recordLinkUse(ctx.db, id);
    const [used] = await ctx.db.select().from(accessCodes).where(eq(accessCodes.id, id));
    expect(used?.useCount).toBe(2);
    expect(used?.firstUsedAt).not.toBeNull();

    await ctx.db.update(accessCodes).set({ active: false }).where(eq(accessCodes.id, id));
    expect(await findPersonalLink(ctx.db, token)).toBeNull();
  });

  it("their page is public, other pages are not", () => {
    expect(isPublicPathname("/i/abcdefghijklmnopqrstuv")).toBe(true);
    expect(isPublicPathname("/access")).toBe(true);
    expect(isPublicPathname("/i")).toBe(false);
    expect(isPublicPathname("/i/a/b")).toBe(false);
    expect(isPublicPathname("/programme")).toBe(false);
  });
});
