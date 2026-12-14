import { join } from "node:path";
import { buildImages } from "@noces/content/images/build";
import type { ContentModule } from "@noces/content/module";
import { contentFiles } from "@noces/content/visibility";
import { modules } from "../wedding.config";

// Variants of the pictures of private/ (AVIF, WebP, previews) and their manifest; every picture
// named in the content must be there.
const content = modules.find((m): m is ContentModule => m.name === "content");
const referenced = content ? contentFiles(content.content, null) : [];
const result = await buildImages({ dir: join(import.meta.dirname, "..", "private"), referenced });
console.log(`Pictures: ${result.pictures}, variants generated: ${result.generated}, removed: ${result.removed}.`);
