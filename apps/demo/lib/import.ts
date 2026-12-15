import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { picturesDir } from "@noces/content/images/manifest";
import { buildImages } from "@noces/content/images/build";
import type { Content } from "@noces/content/config";
import { contentFiles } from "@noces/content/visibility";
import type { NocesDb } from "@noces/core/db";
import { enabledModule, importWedding, type WeddingFile } from "@noces/core/tenancy";
import { modules } from "../noces.config";

/**
 * Imports the wedding of a folder (`wedding.ts`, pictures in `pictures/`): configuration and
 * modules validated and saved, then the variants of the pictures its content shows, in the
 * wedding's storage. Used by `pnpm wedding:import` and the end-to-end setup.
 */
export async function importWeddingFolder(db: NocesDb, folder: string) {
  const dir = resolve(folder);
  const file = ((await import(pathToFileURL(join(dir, "wedding.ts")).href)) as { default: WeddingFile }).default;
  const { site, created } = await importWedding(db, file, modules);
  const content = enabledModule<Content>(site, "content")?.settings;
  const pictures = await buildImages({ dir: join(dir, "pictures"), out: picturesDir(site.id), referenced: content ? contentFiles(content, null) : [] });
  return { site, created, pictures };
}
