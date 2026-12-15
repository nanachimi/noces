import { and, eq, isNull, sql } from "drizzle-orm";
import type { WeddingInput } from "../config/schema";
import type { NocesDb } from "../db/client";
import { weddings } from "../db/schema";
import type { NocesModule } from "../modules";
import { isWeddingSlug } from "./hosts";
import { type ModuleEntry, parseSite, type Site } from "./site";

/*
 * A wedding written as a file (demo, tests, self-hosting, until the back-office edits everything):
 * its address, its configuration and its modules. `importWedding` validates it like the platform
 * does and saves it.
 */

export type WeddingFile = { slug: string; wedding: WeddingInput; modules: ModuleEntry[] };

/** Types a wedding file (`export default defineWeddingFile({…})`). */
export const defineWeddingFile = (file: WeddingFile): WeddingFile => file;

/**
 * Creates or updates the wedding of `file` (by address), after validating it against the app's
 * modules. A wedding carried over from a one-wedding install (no configuration yet) becomes this
 * one when the address is new, with its codes, guests and journal.
 */
export async function importWedding(db: NocesDb, file: WeddingFile, registry: readonly NocesModule[]): Promise<{ site: Site; created: boolean }> {
  if (!isWeddingSlug(file.slug)) throw new Error(`[noces] "${file.slug}" cannot be a wedding address (lowercase letters, digits and hyphens; not reserved)`);
  // Throws with every problem before anything is written.
  parseSite({ id: "00000000-0000-0000-0000-000000000000", slug: file.slug, config: file.wedding, modules: file.modules }, registry);
  const values = { config: file.wedding, modules: file.modules, updatedAt: sql`now()` };
  return db.transaction(async (tx) => {
    const [existing] = await tx.select({ id: weddings.id }).from(weddings).where(eq(weddings.slug, file.slug)).for("update");
    let id = existing?.id;
    let created = false;
    if (id) await tx.update(weddings).set(values).where(eq(weddings.id, id));
    else {
      const carried = await tx.select({ id: weddings.id }).from(weddings).where(and(isNull(weddings.config), eq(weddings.slug, "imported"))).for("update");
      if (carried.length === 1) {
        id = carried[0]!.id;
        await tx.update(weddings).set({ ...values, slug: file.slug }).where(eq(weddings.id, id));
      } else {
        id = (await tx.insert(weddings).values({ slug: file.slug, config: file.wedding, modules: file.modules }).returning({ id: weddings.id }))[0]!.id;
        created = true;
      }
    }
    const site = parseSite({ id, slug: file.slug, config: file.wedding, modules: file.modules }, registry)!;
    return { site, created };
  });
}
