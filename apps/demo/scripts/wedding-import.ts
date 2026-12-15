/*
 * Imports a wedding written as a folder (until the back-office edits everything):
 *   pnpm wedding:import weddings/camille-sacha [weddings/noa-eli …]
 * Creates it, or updates it by its address (`slug`). Database: DATABASE_URL; pictures:
 * NOCES_STORAGE_DIR (default storage/).
 */
import { getDb } from "@noces/core/db";
import { importWeddingFolder } from "../lib/import";

const folders = process.argv.slice(2);
if (folders.length === 0) throw new Error("Usage: pnpm wedding:import <folder> [<folder>…]");
for (const folder of folders) {
  const { site, created, pictures } = await importWeddingFolder(getDb(), folder);
  console.log(`${created ? "Created" : "Updated"} ${site.slug} (${site.id}); pictures: ${pictures.pictures}, variants generated: ${pictures.generated}.`);
}
process.exit(0);
