import { hash, verify } from "@node-rs/argon2";

/** Longest input accepted (argon2 is not even run beyond). */
export const MAX_CODE_LENGTH = 64;
/** Shortest code that can be created (after normalisation). */
export const MIN_CODE_LENGTH = 6;

/** Canonical form: case and spaces do not matter ("cs 2028", "CS2028" and "Cs 2028" are equal). */
export function normalizeCode(raw: string) {
  return raw.normalize("NFKC").replace(/\s+/g, "").toUpperCase();
}

/** argon2id hash (OWASP defaults of @node-rs/argon2) of the normalised code. */
export function hashCode(raw: string) {
  return hash(normalizeCode(raw));
}

/** Compares an already normalised code with a hash; never throws. */
export async function matchesHash(normalized: string, codeHash: string) {
  try {
    return await verify(codeHash, normalized);
  } catch {
    return false;
  }
}
