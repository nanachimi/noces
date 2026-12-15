import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { weddingStorageDir } from "@noces/core/tenancy";
import { type ImageManifest, MANIFEST_FILE, PRIVATE_URL, GEN_FOLDER, type PrivateImageData } from "./types";

/** Variants and manifest of a wedding's pictures: <storage>/<wedding id>/pictures. */
export const picturesDir = (weddingId: string) => join(weddingStorageDir(weddingId), "pictures");

type Loaded = { manifest: ImageManifest; mtimeMs: number; owners: Map<string, string> };
const cache = new Map<string, Loaded>();
const EMPTY: Loaded = { manifest: { version: 1, images: {} }, mtimeMs: 0, owners: new Map() };

/**
 * The manifest written by `buildImages` for a wedding, read again when it changes (an import is
 * taken into account without restarting). Missing: no picture at all.
 */
function load(weddingId: string): Loaded {
  const path = join(picturesDir(weddingId), MANIFEST_FILE);
  let mtimeMs: number;
  try {
    mtimeMs = statSync(path).mtimeMs;
  } catch {
    return EMPTY;
  }
  const hit = cache.get(path);
  if (hit?.mtimeMs === mtimeMs) return hit;
  const manifest = JSON.parse(readFileSync(path, "utf8")) as ImageManifest;
  const owners = new Map<string, string>();
  for (const [key, image] of Object.entries(manifest.images)) for (const v of [...image.avif, ...image.webp]) owners.set(v.src, key);
  const loaded = { manifest, mtimeMs, owners };
  cache.set(path, loaded);
  return loaded;
}

/** A picture of a wedding ("gallery/lake.jpg"); an error if it was never imported. */
export function privateImage(weddingId: string, file: string): PrivateImageData {
  const image = load(weddingId).manifest.images[file];
  if (!image) throw new Error(`[noces] private picture "${file}" not found: import the wedding's pictures (pnpm wedding:import)`);
  return image;
}

/** Source picture of a generated variant ("abc…-960.webp" → "gallery/lake.jpg"), if any. */
export function variantOwner(weddingId: string, name: string): string | undefined {
  return load(weddingId).owners.get(`${PRIVATE_URL}/${GEN_FOLDER}/${name}`);
}
