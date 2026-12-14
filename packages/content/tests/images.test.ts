import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildImages } from "../src/images/build";
import { privateImage, variantOwner } from "../src/images/manifest";

let dir: string;
const picture = (width: number, height: number) => sharp({ create: { width, height, channels: 3, background: { r: 120, g: 150, b: 180 } } }).jpeg().toBuffer();

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "noces-images-"));
  await mkdir(join(dir, "gallery"));
  await writeFile(join(dir, "gallery", "large.jpg"), await picture(2000, 1000));
  await writeFile(join(dir, "small.jpg"), await picture(600, 800));
  await writeFile(join(dir, "notes.txt"), "not a picture");
  process.env.NOCES_PRIVATE_DIR = dir;
});
afterAll(async () => {
  delete process.env.NOCES_PRIVATE_DIR;
  await rm(dir, { recursive: true, force: true });
});

describe("private pictures", () => {
  it("variants in AVIF and WebP, never wider than the source, and a manifest", async () => {
    expect(await buildImages({ dir, referenced: ["gallery/large.jpg"] })).toEqual({ pictures: 2, generated: 10, removed: 0 });
    const large = privateImage("gallery/large.jpg");
    expect(large).toMatchObject({ width: 2000, height: 1000 });
    expect(large.webp.map((v) => v.width)).toEqual([480, 960, 1600]);
    expect(privateImage("small.jpg").avif.map((v) => v.width)).toEqual([480, 600]);
    expect(large.blurDataURL).toMatch(/^data:image\/webp;base64,/);
    const name = large.avif[0]!.src.split("/").pop()!;
    expect(large.avif[0]!.src).toBe(`/private/_gen/${name}`);
    expect(variantOwner(name)).toBe("gallery/large.jpg");
    expect(variantOwner("0000000000000000-480.webp")).toBeUndefined();
  });

  it("skips unchanged pictures and removes variants no longer used", async () => {
    expect(await buildImages({ dir })).toMatchObject({ generated: 0, removed: 0 });
    await rm(join(dir, "small.jpg"));
    expect(await buildImages({ dir })).toMatchObject({ pictures: 1, generated: 0, removed: 4 });
    expect((await readdir(join(dir, "_gen"))).sort()).toHaveLength(7);
    expect(() => privateImage("small.jpg")).toThrow(/pnpm images/);
  });

  it("stops when the content names a picture that is not there", async () => {
    await expect(buildImages({ dir, referenced: ["gallery/missing.jpg"] })).rejects.toThrow(/gallery\/missing\.jpg/);
  });
});
