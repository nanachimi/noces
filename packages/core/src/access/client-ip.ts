import { createHmac } from "node:crypto";
import { sessionSecret } from "./secret";

/**
 * The client's IP. On Vercel, `x-real-ip` and `x-forwarded-for` are set by the platform (a value
 * sent by the client is overwritten); elsewhere configure the proxy to do the same.
 */
export function clientIp(headers: Headers) {
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || "unknown";
}

/** HMAC-SHA256 of the IP: rate limiting without ever storing the address. */
export function hashIp(ip: string) {
  return createHmac("sha256", sessionSecret()).update(`ip:${ip}`).digest("hex");
}
