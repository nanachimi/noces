/** A first or last name typed by a guest: spaces collapsed, no control characters, 60 at most; null if empty. */
export function cleanName(value: unknown) {
  if (typeof value !== "string") return null;
  const cleaned = value.replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim().slice(0, 60);
  return cleaned === "" ? null : cleaned;
}
