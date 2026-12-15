import { eq } from "drizzle-orm";
import { defineWedding, WeddingConfigError } from "../config/define";
import type { Wedding, WeddingInput } from "../config/schema";
import type { NocesDb } from "../db/client";
import { weddings } from "../db/schema";
import type { EnabledModule, ModuleContext, NocesModule } from "../modules";

/*
 * A wedding of the platform as pages and actions use it: its id (sessions, row-level security),
 * its address, its validated configuration and the modules it enabled with their settings.
 */

export type Site = {
  id: string;
  slug: string;
  wedding: Wedding;
  /** Enabled modules, in the order of the app's module list. */
  modules: readonly EnabledModule[];
};

/** How a wedding lists its modules: `[{ name: "content", settings: {…} }, { name: "guests" }]`. */
export type ModuleEntry = { name: string; settings?: unknown };

/** What `weddings` stores: the configuration as entered and the module entries. */
export type WeddingRecord = { id: string; slug: string; config: unknown; modules: unknown };

/**
 * Validates a wedding's configuration and modules against the app's modules (`registry`): the
 * configuration first, then each module's settings against it. Throws a `WeddingConfigError`
 * listing every problem; returns null for a wedding without configuration yet.
 */
export function parseSite(record: WeddingRecord, registry: readonly NocesModule[]): Site | null {
  if (record.config === null || record.config === undefined) return null;
  const wedding = defineWedding(record.config as WeddingInput);
  const entries = Array.isArray(record.modules) ? (record.modules as ModuleEntry[]) : [];
  const issues: string[] = [];
  const names = entries.map((entry) => entry?.name);
  names.forEach((name, i) => {
    if (typeof name !== "string" || !registry.some((m) => m.name === name)) issues.push(`modules.${i}: unknown module "${String(name)}"`);
    else if (names.indexOf(name) !== i) issues.push(`modules.${i}: "${name}" is listed twice`);
  });
  if (issues.length > 0) throw new WeddingConfigError(issues);

  const modules: EnabledModule[] = [];
  for (const module of registry) {
    const entry = entries.find((e) => e.name === module.name);
    if (!entry) continue;
    try {
      modules.push({ module, settings: module.settings ? module.settings(wedding, entry.settings ?? {}) : undefined });
    } catch (error) {
      if (error instanceof WeddingConfigError) issues.push(...error.issues);
      else throw error;
    }
  }
  if (issues.length > 0) throw new WeddingConfigError(issues);
  return { id: record.id, slug: record.slug, wedding, modules };
}

/** The wedding whose address is `slug`, validated; null when there is none (or not set up yet). */
export async function loadSite(db: NocesDb, slug: string, registry: readonly NocesModule[]): Promise<Site | null> {
  const [row] = await db
    .select({ id: weddings.id, slug: weddings.slug, config: weddings.config, modules: weddings.modules })
    .from(weddings)
    .where(eq(weddings.slug, slug))
    .limit(1);
  return row ? parseSite(row, registry) : null;
}

/** The module `name` when the wedding enabled it. */
export function enabledModule<S = unknown>(site: Site, name: string): EnabledModule<S> | undefined {
  return site.modules.find((m) => m.module.name === name) as EnabledModule<S> | undefined;
}

/** What a module's functions receive: the wedding and the module's settings. */
export const moduleContext = <S>(site: Site, enabled: EnabledModule<S>): ModuleContext<S> => ({ wedding: site.wedding, settings: enabled.settings });
