import { currentSite, getAccess } from "@noces/core/server";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { currentContent } from "../content";
import { picturesDir, variantOwner } from "../images/manifest";
import { GEN_FOLDER, VARIANT_NAME } from "../images/types";
import { contentFiles } from "../visibility";

const TYPES = { avif: "image/avif", webp: "image/webp" } as const;
const notFound = () => new Response("Not found", { status: 404 });

/**
 * GET /private/_gen/<variant>: a generated variant of a private picture of the request's wedding,
 * only to a session whose access level sees a place where the content shows that picture. Anything else (sources,
 * manifest, pictures the content does not show, or shows to other access levels) answers 404, as
 * if it did not exist. proxy.ts already refuses requests without a session (defence in depth).
 */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const access = await getAccess();
  if (!access) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { path } = await params;
  const name = path[1];
  if (path.length !== 2 || path[0] !== GEN_FOLDER || !name || !VARIANT_NAME.test(name)) return notFound();
  const site = await currentSite();
  const owner = variantOwner(site.id, name);
  if (!owner || !contentFiles(await currentContent(), access.celebrations).has(owner)) return notFound();
  try {
    const data = await readFile(join(picturesDir(site.id), name));
    return new Response(new Uint8Array(data), {
      headers: {
        "content-type": TYPES[name.endsWith(".avif") ? "avif" : "webp"],
        // Names carry a hash of the picture: never changed, cached in the browser only.
        "cache-control": "private, max-age=31536000, immutable",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return notFound();
  }
}
