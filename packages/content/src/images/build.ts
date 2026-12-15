import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import sharp from "sharp";
import { GEN_FOLDER, type ImageManifest, MANIFEST_FILE, PRIVATE_URL, type PrivateImageData, TARGET_WIDTHS } from "./types";

const SOURCE = /\.(jpe?g|png|webp)$/i;

async function sources(dir: string, root = dir): Promise<string[]> {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  const found = await Promise.all(
    entries.map(async (entry) => {
      if (entry.name.startsWith(".") || (dir === root && entry.name === GEN_FOLDER)) return [];
      const path = join(dir, entry.name);
      if (entry.isDirectory()) return sources(path, root);
      return entry.isFile() && SOURCE.test(entry.name) ? [relative(root, path).split(sep).join("/")] : [];
    }),
  );
  return found.flat().sort();
}

/**
 * Generates the variants of every picture of `dir` (a wedding's pictures) into `out` (default
 * `dir/_gen/`; a wedding's `picturesDir`): AVIF and WebP at 480, 960 and 1600 px (never above the
 * source), a blurred preview, and the manifest read by the pages. Names carry a hash of the
 * source: unchanged pictures are skipped, and variants can be cached for ever. Files no longer
 * used are removed. `referenced`: pictures the content shows; one that is missing stops the build.
 */
export async function buildImages({ dir, out, referenced = [] }: { dir: string; out?: string; referenced?: Iterable<string> }) {
  const files = await sources(dir);
  const missing = [...new Set(referenced)].filter((file) => !files.includes(file));
  if (missing.length > 0) throw new Error(`[noces] pictures named in the content but missing from ${dir}:\n${missing.map((f) => `  - ${f}`).join("\n")}`);

  const gen = out ?? join(dir, GEN_FOLDER);
  await mkdir(gen, { recursive: true });
  const existing = new Set(await readdir(gen));
  const keep = new Set([MANIFEST_FILE, ".gitignore"]);
  const manifest: ImageManifest = { version: 1, images: {} };
  let generated = 0;

  for (const file of files) {
    const buffer = await readFile(join(dir, file));
    const hash = createHash("sha256").update(buffer).digest("hex").slice(0, 16);
    // Orientation from EXIF applied once; metadata stripped from every variant.
    const { data: upright, info } = await sharp(buffer).rotate().toBuffer({ resolveWithObject: true });
    const widths = [...new Set([...TARGET_WIDTHS.filter((w) => w < info.width), Math.min(info.width, TARGET_WIDTHS.at(-1)!)])];
    const image: PrivateImageData = { width: info.width, height: info.height, blurDataURL: "", avif: [], webp: [] };
    for (const width of widths) {
      for (const format of ["avif", "webp"] as const) {
        const name = `${hash}-${width}.${format}`;
        keep.add(name);
        image[format].push({ width, src: `${PRIVATE_URL}/${GEN_FOLDER}/${name}` });
        if (existing.has(name)) continue;
        const resized = sharp(upright).resize({ width });
        await writeFile(join(gen, name), await (format === "avif" ? resized.avif({ quality: 55 }) : resized.webp({ quality: 78 })).toBuffer());
        generated++;
      }
    }
    const blur = await sharp(upright).resize({ width: 16 }).webp({ quality: 40 }).toBuffer();
    image.blurDataURL = `data:image/webp;base64,${blur.toString("base64")}`;
    manifest.images[file] = image;
  }

  await writeFile(join(gen, MANIFEST_FILE), `${JSON.stringify(manifest, null, 2)}\n`);
  const removed = [...existing].filter((name) => !keep.has(name));
  await Promise.all(removed.map((name) => rm(join(gen, name))));
  return { pictures: files.length, generated, removed: removed.length };
}
