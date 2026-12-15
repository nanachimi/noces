import { requireModule } from "@noces/core/server";
import type { Content } from "./config";

/** The content of the request's wedding; 404 when the wedding did not enable the module. */
export async function currentContent(): Promise<Content> {
  return (await requireModule<Content>("content")).settings;
}
