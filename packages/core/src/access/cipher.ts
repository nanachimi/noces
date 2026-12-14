import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { sessionSecret } from "./secret";

/*
 * A collective code is also kept encrypted (AES-256-GCM, key derived from SESSION_SECRET) so the
 * back-office can show it; only its hash checks the input. Changing SESSION_SECRET makes the copy
 * unreadable (the code keeps working): the couple types it again once.
 */

const key = () => createHash("sha256").update(`noces:collective-code:${sessionSecret()}`).digest();

export function encryptCode(code: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(code, "utf8"), cipher.final()]);
  return [iv, cipher.getAuthTag(), data].map((b) => b.toString("base64url")).join(".");
}

/** The code in clear, or null (absent, or encrypted with another secret). */
export function decryptCode(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const [iv, tag, data] = value.split(".").map((part) => Buffer.from(part, "base64url"));
    if (!iv || !tag || !data) return null;
    const decipher = createDecipheriv("aes-256-gcm", key(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
