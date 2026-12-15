import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashCode, verifyAccessCode } from "../src/access";
import { WeddingConfigError } from "../src/config";
import { accessCodes, accessLog, weddings, withWedding } from "../src/db";
import { defineModule } from "../src/modules";
import { forwardedHeaders, signedForward, SIGNATURE_HEADER, WEDDING_HEADER } from "../src/next/forwarded";
import { importWedding, isWeddingSlug, parseSite, weddingSlugOfHost } from "../src/tenancy";
import { testDb } from "./db";
import { wedding as config } from "./fixtures/wedding";

let ctx: Awaited<ReturnType<typeof testDb>>;
let other: string;
beforeAll(async () => {
  ctx = await testDb();
  other = (await ctx.db.insert(weddings).values({ slug: "other-wedding", config: {} }).returning())[0]!.id;
});
afterAll(() => ctx.close());

describe("addresses", () => {
  const settings = { rootDomain: "noces.example", defaultWedding: null };

  it("<slug>.<root domain> is the wedding <slug>; anything else is not a wedding", () => {
    expect(weddingSlugOfHost("camille-sacha.noces.example", settings)).toBe("camille-sacha");
    expect(weddingSlugOfHost("Camille-Sacha.NOCES.example:443", settings)).toBe("camille-sacha");
    expect(weddingSlugOfHost("noces.example", settings)).toBeNull();
    expect(weddingSlugOfHost("a.b.noces.example", settings)).toBeNull();
    expect(weddingSlugOfHost("www.noces.example", settings)).toBeNull();
    expect(weddingSlugOfHost("camille-sacha.noces.example.evil.test", settings)).toBeNull();
    expect(weddingSlugOfHost("evilnoces.example", settings)).toBeNull();
    expect(weddingSlugOfHost(null, settings)).toBeNull();
  });

  it("the root domain serves the default wedding when there is one (self-hosting, development)", () => {
    expect(weddingSlugOfHost("localhost:3200", { rootDomain: "localhost", defaultWedding: "camille-sacha" })).toBe("camille-sacha");
    expect(weddingSlugOfHost("alex-robin.localhost:3200", { rootDomain: "localhost", defaultWedding: "camille-sacha" })).toBe("alex-robin");
  });

  it("wedding addresses: lowercase letters, digits and hyphens, never a reserved one", () => {
    expect(isWeddingSlug("camille-sacha")).toBe(true);
    expect(isWeddingSlug("www")).toBe(false);
    expect(isWeddingSlug("Camille")).toBe(false);
    expect(isWeddingSlug("camille-")).toBe(false);
    expect(isWeddingSlug("2028-camille")).toBe(false);
  });
});

describe("the wedding passed on by the proxy", () => {
  it("is accepted only as the proxy signed it: a browser cannot name another wedding", () => {
    const incoming = new Headers({ [WEDDING_HEADER]: "noa-eli", cookie: "a=b" });
    expect(signedForward(incoming)).toBeNull();
    const forwarded = forwardedHeaders(incoming, "camille-sacha", "camille-sacha.noces.example");
    expect(signedForward(forwarded)).toEqual({ slug: "camille-sacha", host: "camille-sacha.noces.example" });
    expect(forwarded.get("cookie")).toBe("a=b");
    const tampered = new Headers(forwarded);
    tampered.set(WEDDING_HEADER, "noa-eli");
    expect(signedForward(tampered)).toBeNull();
    tampered.set(WEDDING_HEADER, "camille-sacha");
    tampered.set(SIGNATURE_HEADER, "x");
    expect(signedForward(tampered)).toBeNull();
  });
});

describe("row-level security", () => {
  const addCode = (weddingId: string, label: string) =>
    withWedding(ctx.db, weddingId, async (db) => (await db.insert(accessCodes).values({ label, level: "all", codeHash: await hashCode(label) }).returning())[0]!);

  it("a wedding reads, changes and deletes only its own rows", async () => {
    const mine = await addCode(ctx.weddingId, "MINE-2028");
    const theirs = await addCode(other, "THEIRS-2028");
    expect(mine.weddingId).toBe(ctx.weddingId);
    expect(theirs.weddingId).toBe(other);

    const seen = await withWedding(ctx.db, ctx.weddingId, (db) => db.select({ id: accessCodes.id }).from(accessCodes));
    expect(seen.map((r) => r.id)).toContain(mine.id);
    expect(seen.map((r) => r.id)).not.toContain(theirs.id);
    const updated = await withWedding(ctx.db, ctx.weddingId, (db) => db.update(accessCodes).set({ label: "taken" }).where(eq(accessCodes.id, theirs.id)).returning());
    expect(updated).toEqual([]);
    const deleted = await withWedding(ctx.db, ctx.weddingId, (db) => db.delete(accessCodes).where(eq(accessCodes.id, theirs.id)).returning());
    expect(deleted).toEqual([]);
    const [still] = await ctx.db.select().from(accessCodes).where(eq(accessCodes.id, theirs.id));
    expect(still?.label).toBe("THEIRS-2028");
  });

  it("a row cannot be written into another wedding, nor moved there", async () => {
    await expect(
      withWedding(ctx.db, ctx.weddingId, async (db) => db.insert(accessCodes).values({ weddingId: other, label: "x", level: "all", codeHash: await hashCode("SNEAKY-2028") })),
    ).rejects.toThrow();
    const mine = await addCode(ctx.weddingId, "MOVE-2028");
    await expect(withWedding(ctx.db, ctx.weddingId, (db) => db.update(accessCodes).set({ weddingId: other }).where(eq(accessCodes.id, mine.id)))).rejects.toThrow();
  });

  it("a code of one wedding never opens another", async () => {
    await addCode(other, "OTHER-CODE-28");
    const result = await withWedding(ctx.db, ctx.weddingId, (db) => verifyAccessCode(db, { code: "OTHER-CODE-28", ipHash: "ip", retentionDays: 30 }));
    expect(result).toEqual({ ok: false, reason: "invalid" });
    // The failed attempt is the wedding's own.
    const attempts = await ctx.db.select({ weddingId: accessLog.weddingId }).from(accessLog);
    expect(attempts.every((a) => a.weddingId === ctx.weddingId)).toBe(true);
  });

  it("without a wedding, the wedding role sees nothing and writes nothing", async () => {
    const run = (statement: ReturnType<typeof sql>) =>
      ctx.db.transaction(async (tx) => {
        await tx.execute(sql`select set_config('role', 'noces_tenant', true), set_config('noces.wedding_id', '', true)`);
        return tx.execute(statement);
      });
    const rows = (await run(sql`select count(*)::int as n from access_codes`)) as unknown as { rows: { n: number }[] };
    expect(rows.rows[0]!.n).toBe(0);
    await expect(run(sql`insert into access_codes (label, level, code_hash) values ('x', 'all', 'h')`)).rejects.toThrow();
    await expect(run(sql`select count(*) from weddings`)).rejects.toThrow();
  });

  it("every table but the platform's belongs to a wedding, with row-level security forced", async () => {
    const PLATFORM = ["weddings", "wedding_members", "admin_users", "admin_login_log"];
    const result = (await ctx.db.execute(sql`
      select c.relname as name, c.relrowsecurity as enabled, c.relforcerowsecurity as forced,
        exists (select 1 from information_schema.columns k where k.table_schema = 'public' and k.table_name = c.relname and k.column_name = 'wedding_id') as scoped,
        exists (select 1 from pg_policies p where p.schemaname = 'public' and p.tablename = c.relname and p.policyname = 'noces_wedding') as policy
      from pg_class c join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = 'public' and c.relkind = 'r'`)) as unknown as { rows: { name: string; enabled: boolean; forced: boolean; scoped: boolean; policy: boolean }[] };
    const tables = result.rows.filter((t) => !PLATFORM.includes(t.name));
    expect(tables.map((t) => t.name).sort()).toEqual(["access_code_entries", "access_codes", "access_log", "admin_audit_log"]);
    for (const table of tables) expect(table, table.name).toMatchObject({ enabled: true, forced: true, scoped: true, policy: true });
  });
});

describe("a wedding's configuration and modules", () => {
  const guests = defineModule<{ message: string }>({
    name: "guests",
    settings: (_wedding, input) => {
      const message = (input as { message?: unknown }).message ?? "default";
      if (typeof message !== "string") throw new WeddingConfigError(["guests.message: a text"]);
      return { message };
    },
  });
  const content = defineModule({ name: "content" });
  const registry = [content, guests];
  const record = (modules: unknown) => ({ id: ctx.weddingId, slug: "test-wedding", config: config, modules });

  it("validated with its modules' settings, in the app's order; null until it has a configuration", () => {
    const site = parseSite(record([{ name: "guests", settings: { message: "hi" } }, { name: "content" }]), registry)!;
    expect(site.modules.map((m) => m.module.name)).toEqual(["content", "guests"]);
    expect(site.modules[1]!.settings).toEqual({ message: "hi" });
    expect(parseSite({ ...record([]), config: null }, registry)).toBeNull();
  });

  it("lists every problem: unknown or repeated module, invalid settings, invalid configuration", () => {
    const issues = (modules: unknown, base = config as unknown) => {
      try {
        parseSite({ ...record(modules), config: base }, registry);
        return [];
      } catch (error) {
        return (error as WeddingConfigError).issues;
      }
    };
    expect(issues([{ name: "menu" }])).toEqual(['modules.0: unknown module "menu"']);
    expect(issues([{ name: "content" }, { name: "content" }])).toEqual(['modules.1: "content" is listed twice']);
    expect(issues([{ name: "guests", settings: { message: 3 } }])).toEqual(["guests.message: a text"]);
    expect(issues([], { ...config, timeZone: "" })[0]).toMatch(/^timeZone: /);
  });

  it("import: creates, then updates by address; takes over a wedding carried over from a one-wedding install", async () => {
    const file = { slug: "alex-robin", wedding: config, modules: [{ name: "content" }] };
    const first = await importWedding(ctx.db, file, registry);
    expect(first.created).toBe(true);
    const again = await importWedding(ctx.db, { ...file, modules: [] }, registry);
    expect(again).toMatchObject({ created: false, site: { id: first.site.id, modules: [] } });

    const [carried] = await ctx.db.insert(weddings).values({ slug: "imported" }).returning();
    const adopted = await importWedding(ctx.db, { ...file, slug: "sam-lou" }, registry);
    expect(adopted).toMatchObject({ created: false, site: { id: carried!.id, slug: "sam-lou" } });
    await expect(importWedding(ctx.db, { ...file, slug: "www" }, registry)).rejects.toThrow(/cannot be a wedding address/);
    await expect(importWedding(ctx.db, { ...file, modules: [{ name: "menu" }] }, registry)).rejects.toThrow(WeddingConfigError);
  });
});
