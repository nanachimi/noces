import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { GEN_FOLDER, type ImageManifest, MANIFEST_FILE, PRIVATE_URL, type PrivateImageData } from "./types";

/** The app's private/ folder (NOCES_PRIVATE_DIR to move it). */
export const privateDir = () => process.env.NOCES_PRIVATE_DIR ?? join(process.cwd(), "private");

let cache: { manifest: ImageManifest; mtimeMs: number; owners: Map<string, string> } | undefined;

/**
 * The manifest written by `buildImages`, read again when it changes (a rebuild during `next dev`
 * is taken into account without restarting). Missing: no picture at all.
 */
function load() {
  const path = join(privateDir(), GEN_FOLDER, MANIFEST_FILE);
  let mtimeMs: number;
  try {
    mtimeMs = statSync(path).mtimeMs;
  } catch {
    return { manifest: { version: 1, images: {} } as ImageManifest, owners: new Map<string, string>() };
  }
  if (cache?.mtimeMs !== mtimeMs) {
    const manifest = JSON.parse(readFileSync(path, "utf8")) as ImageManifest;
    const owners = new Map<string, string>();
    for (const [key, image] of Object.entries(manifest.images)) for (const v of [...image.avif, ...image.webp]) owners.set(v.src, key);
    cache = { manifest, mtimeMs, owners };
  }
  return cache;
}

/** A picture of private/ ("gallery/lake.jpg"); an error if it was never built. */
export function privateImage(file: string): PrivateImageData {
  const image = load().manifest.images[file];
  if (!image) throw new Error(`[noces] private picture "${file}" not found: run the images script (pnpm images)`);
  return image;
}

/** Source picture of a generated variant ("abc…-960.webp" → "gallery/lake.jpg"), if any. */
export function variantOwner(name: string): string | undefined {
  return load().owners.get(`${PRIVATE_URL}/${GEN_FOLDER}/${name}`);
}
