import { join } from "node:path";

/**
 * Files of one wedding on this server (pictures and their variants): NOCES_STORAGE_DIR (default
 * `storage/` in the app's folder), one folder per wedding id. Object storage comes with picture
 * uploads in the back-office.
 */
export function weddingStorageDir(weddingId: string, env: Record<string, string | undefined> = process.env) {
  if (!/^[0-9a-f-]{36}$/i.test(weddingId)) throw new Error(`[noces] not a wedding id: ${weddingId}`);
  // Data written at run time, not source: never traced into the build.
  return join(/*turbopackIgnore: true*/ env.NOCES_STORAGE_DIR?.trim() || join(/*turbopackIgnore: true*/ process.cwd(), "storage"), weddingId);
}
