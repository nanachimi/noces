import { modules } from "@noces/wedding";
import type { Content } from "./config";
import type { ContentModule } from "./module";

/** The content of this wedding (wedding.config.ts, `contentModule(…)` in `modules`). */
export function getContent(): Content {
  const module = modules.find((m): m is ContentModule => m.name === "content" && "content" in m);
  if (!module) throw new Error("[noces] the content module is not listed in the modules of wedding.config.ts");
  return module.content;
}
