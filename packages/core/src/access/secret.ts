/** SESSION_SECRET as bytes; at least 32 characters, else nothing can be signed or verified. */
export function sessionSecret(): string {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET is missing or shorter than 32 characters");
  return secret;
}
