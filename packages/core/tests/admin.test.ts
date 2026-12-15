import { randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  ADMIN_RATE_LIMIT,
  changeAdminPassword,
  changeCollectiveCodeValue,
  cleanAdminName,
  codesSummary,
  createAdminToken,
  createCollectiveCode,
  generatePassword,
  hashPassword,
  initials,
  journalRows,
  listCollectiveCodes,
  revealCollectiveCode,
  verifyAdminLogin,
  verifyAdminToken,
} from "../src/admin";
import { CORE_SECTIONS } from "../src/admin/i18n";
import { decryptCode, recordCodeEntry, verifyAccessCode } from "../src/access";
import { accessCodeEntries, accessCodes, accessLog, adminAuditLog, adminLoginLog, adminUsers, weddingMembers, weddings } from "../src/db";
import { testDb } from "./db";

let ctx: Awaited<ReturnType<typeof testDb>>;
beforeAll(async () => {
  ctx = await testDb();
});
afterAll(() => ctx.close());
beforeEach(async () => {
  for (const table of [adminAuditLog, adminLoginLog, adminUsers, accessCodeEntries, accessLog, accessCodes]) await ctx.db.delete(table);
});

const LEVELS = ["all", "party"];
const addAdmin = async (email = "camille@example.com", password = "a-long-password-123") => {
  const [admin] = await ctx.db.insert(adminUsers).values({ email, name: "Camille Dupont", passwordHash: await hashPassword(password), locale: "fr" }).returning();
  await ctx.db.insert(weddingMembers).values({ weddingId: ctx.weddingId, adminId: admin!.id });
  return admin!;
};

describe("sign-in", () => {
  it("right password only, same answer for an unknown account, another wedding's account or a disabled one", async () => {
    const admin = await addAdmin();
    expect(await verifyAdminLogin(ctx.db, { email: " Camille@Example.com ", password: "a-long-password-123", ipHash: "ip1", weddingId: ctx.weddingId })).toEqual({ ok: true, adminId: admin.id });
    expect(await verifyAdminLogin(ctx.db, { email: "camille@example.com", password: "wrong", ipHash: "ip1", weddingId: ctx.weddingId })).toEqual({ ok: false, reason: "invalid" });
    expect(await verifyAdminLogin(ctx.db, { email: "nobody@example.com", password: "x", ipHash: "ip1", weddingId: ctx.weddingId })).toEqual({ ok: false, reason: "invalid" });
    const [other] = await ctx.db.insert(weddings).values({ slug: "other-wedding", config: {} }).returning();
    expect(await verifyAdminLogin(ctx.db, { email: "camille@example.com", password: "a-long-password-123", ipHash: "ip1", weddingId: other!.id })).toEqual({ ok: false, reason: "invalid" });
    await ctx.db.delete(weddings).where(eq(weddings.id, other!.id));
    await ctx.db.update(adminUsers).set({ active: false });
    expect(await verifyAdminLogin(ctx.db, { email: "camille@example.com", password: "a-long-password-123", ipHash: "ip2", weddingId: ctx.weddingId })).toEqual({ ok: false, reason: "invalid" });
  });

  it("rate limited per IP", async () => {
    await addAdmin();
    for (let i = 0; i < ADMIN_RATE_LIMIT.perIp; i++) await verifyAdminLogin(ctx.db, { email: "camille@example.com", password: "wrong", ipHash: "ip3", weddingId: ctx.weddingId });
    expect(await verifyAdminLogin(ctx.db, { email: "camille@example.com", password: "a-long-password-123", ipHash: "ip3", weddingId: ctx.weddingId })).toEqual({ ok: false, reason: "rate_limited" });
  });

  it("an admin token is bound to its wedding; generated passwords are long and unambiguous", async () => {
    const token = await createAdminToken("id-1", "test-wedding");
    expect(await verifyAdminToken(token, "test-wedding")).toBe("id-1");
    expect(await verifyAdminToken(token, "other-wedding")).toBeNull();
    const password = generatePassword(randomBytes);
    expect(password).toMatch(/^[a-km-zA-HJ-NP-Z2-9]{5}(-[a-km-zA-HJ-NP-Z2-9]{5}){3}$/);
  });
});

describe("profile", () => {
  it("initials, cleaned name, password change rules", async () => {
    expect(initials("camille dupont-martin")).toBe("CD");
    expect(cleanAdminName("  Camille\u0000  Dupont ")).toBe("Camille Dupont");
    expect(cleanAdminName("   ")).toBeNull();
    const admin = await addAdmin();
    const change = (current: string, next: string, confirm = next) => changeAdminPassword(ctx.db, admin.id, { current, next, confirm });
    expect(await change("wrong", "a-new-password-456")).toEqual({ ok: false, error: "current" });
    expect(await change("a-long-password-123", "short")).toEqual({ ok: false, error: "short" });
    expect(await change("a-long-password-123", "a-new-password-456", "other-password-789")).toEqual({ ok: false, error: "different" });
    expect(await change("a-long-password-123", "a-long-password-123")).toEqual({ ok: false, error: "same" });
    expect(await change("a-long-password-123", "a-new-password-456")).toEqual({ ok: true });
    expect(await verifyAdminLogin(ctx.db, { email: "camille@example.com", password: "a-new-password-456", ipHash: "ip4", weddingId: ctx.weddingId })).toMatchObject({ ok: true });
  });
});

describe("collective codes", () => {
  const input = { label: "Famille", code: "Lac 2028", level: "all", isTest: false, maxUses: null };

  it("create: rules, unique code, encrypted copy; the code opens its level", async () => {
    expect(await createCollectiveCode(ctx.db, { ...input, label: " " }, LEVELS)).toEqual({ ok: false, error: "label" });
    expect(await createCollectiveCode(ctx.db, { ...input, code: "abc" }, LEVELS)).toEqual({ ok: false, error: "length" });
    expect(await createCollectiveCode(ctx.db, { ...input, level: "nope" }, LEVELS)).toEqual({ ok: false, error: "level" });
    expect(await createCollectiveCode(ctx.db, { ...input, maxUses: 0 }, LEVELS)).toEqual({ ok: false, error: "uses" });
    const created = await createCollectiveCode(ctx.db, input, LEVELS);
    expect(created.ok).toBe(true);
    expect(await createCollectiveCode(ctx.db, { ...input, label: "Autre", code: "LAC2028" }, LEVELS)).toEqual({ ok: false, error: "duplicate" });
    const [row] = await listCollectiveCodes(ctx.db);
    expect(decryptCode(row!.code.codeCipher)).toBe("Lac 2028");
    expect(await verifyAccessCode(ctx.db, { code: "lac2028", ipHash: "x", retentionDays: 30 })).toMatchObject({ ok: true, level: "all" });
  });

  it("change keeps the id; the old code stops working; same code only refreshes the display; reveal checks the hash", async () => {
    const created = await createCollectiveCode(ctx.db, input, LEVELS);
    if (!created.ok) throw new Error("not created");
    expect(await changeCollectiveCodeValue(ctx.db, created.id, "lac 2028")).toEqual({ ok: true, changed: false });
    expect(await changeCollectiveCodeValue(ctx.db, created.id, "PLAGE-2028")).toEqual({ ok: true, changed: true });
    expect(await verifyAccessCode(ctx.db, { code: "LAC2028", ipHash: "y", retentionDays: 30 })).toMatchObject({ ok: false });
    expect(await verifyAccessCode(ctx.db, { code: "plage-2028", ipHash: "y", retentionDays: 30 })).toMatchObject({ ok: true, codeId: created.id });
    await ctx.db.update(accessCodes).set({ codeCipher: null });
    expect(await revealCollectiveCode(ctx.db, created.id, "wrong-code")).toBe(false);
    expect(await revealCollectiveCode(ctx.db, created.id, "Plage-2028")).toBe(true);
  });

  it("summary and journal: actions with their author, entries with the code's name, newest first", async () => {
    const admin = await addAdmin();
    const created = await createCollectiveCode(ctx.db, input, LEVELS);
    if (!created.ok) throw new Error("not created");
    await ctx.db.insert(adminAuditLog).values({ adminId: admin.id, adminEmail: admin.email, action: "code.create", params: { label: "Famille" }, createdAt: new Date("2020-01-01T10:00:00Z") });
    await recordCodeEntry(ctx.db, created.id, { firstName: "Léa", lastName: "Martin" }, "fr");
    await verifyAccessCode(ctx.db, { code: "lac 2028", ipHash: "z", retentionDays: 30 });
    expect(await codesSummary(ctx.db)).toEqual({ total: 1, active: 1, uses: 1, entries: 1 });
    const rows = await journalRows(ctx.db);
    expect(rows.map((r) => r.kind)).toEqual(["entry", "admin"]);
    expect(rows[1]).toMatchObject({ author: "Camille Dupont", action: "code.create", params: { label: "Famille" } });
    expect(rows[0]).toMatchObject({ name: "Léa Martin", label: "Famille" });
  });
});

describe("back-office texts", () => {
  it("same keys and placeholders in fr, de and en; French typography", () => {
    for (const section of CORE_SECTIONS) {
      const keys = Object.keys(section.fr).sort();
      for (const locale of ["de", "en"] as const) {
        expect(Object.keys(section[locale]).sort()).toEqual(keys);
        for (const key of keys) {
          const vars = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
          expect(vars(section[locale][key]!), `${locale}: ${key}`).toEqual(vars(section.fr[key]!));
        }
      }
      for (const [key, text] of Object.entries(section.fr)) {
        expect(text, key).not.toMatch(/ [:;!?»]|« /);
      }
    }
  });
});
