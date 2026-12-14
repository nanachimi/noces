import { parseArgs } from "node:util";
import { hashCode, encryptCode, MIN_CODE_LENGTH, normalizeCode } from "@noces/core/access";
import { accessCodes, getDb } from "@noces/core/db";
import { wedding } from "../wedding.config";

/*
 * Creates a collective access code until the back-office does (phase 1c):
 *   pnpm code:create --code "LAC-2028" --label "Famille" --level everyone [--test]
 */
const { values } = parseArgs({ options: { code: { type: "string" }, label: { type: "string" }, level: { type: "string" }, test: { type: "boolean", default: false } } });
const levels = wedding.accessLevels.map((l) => l.id);
if (!values.code || normalizeCode(values.code).length < MIN_CODE_LENGTH) throw new Error(`--code: ${MIN_CODE_LENGTH} characters at least`);
if (!values.level || !levels.includes(values.level)) throw new Error(`--level: one of ${levels.join(", ")}`);
await getDb()
  .insert(accessCodes)
  .values({ label: values.label ?? values.code, level: values.level, codeHash: await hashCode(values.code), codeCipher: encryptCode(values.code), isTest: values.test });
console.log(`Code created for level "${values.level}".`);
process.exit(0);
