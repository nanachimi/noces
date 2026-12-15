import { parseArgs } from "node:util";
import { hashCode, encryptCode, MIN_CODE_LENGTH, normalizeCode } from "@noces/core/access";
import { accessCodes, getDb, withWedding } from "@noces/core/db";
import { loadSite } from "@noces/core/tenancy";
import { modules } from "../noces.config";

/*
 * Creates a collective access code from the command line (the back-office does it too):
 *   pnpm code:create --wedding camille-sacha --code "LAC-2028" --label "Famille" --level everyone [--test]
 */
const { values } = parseArgs({
  options: { wedding: { type: "string" }, code: { type: "string" }, label: { type: "string" }, level: { type: "string" }, test: { type: "boolean", default: false } },
});
const site = values.wedding ? await loadSite(getDb(), values.wedding, modules) : null;
if (!site) throw new Error("--wedding: the address of an imported wedding (e.g. camille-sacha)");
const levels = site.wedding.accessLevels.map((l) => l.id);
if (!values.code || normalizeCode(values.code).length < MIN_CODE_LENGTH) throw new Error(`--code: ${MIN_CODE_LENGTH} characters at least`);
if (!values.level || !levels.includes(values.level)) throw new Error(`--level: one of ${levels.join(", ")}`);
const { code, level, label, test } = values;
await withWedding(getDb(), site.id, async (db) =>
  db.insert(accessCodes).values({ label: label ?? code, level, codeHash: await hashCode(code), codeCipher: encryptCode(code), isTest: test }),
);
console.log(`Code created for ${site.slug}, level "${values.level}".`);
process.exit(0);
