import "server-only";
import { headers } from "next/headers";
import { hostname } from "../tenancy/hosts";
import { signedForward } from "./forwarded";

/**
 * Public address of the request's wedding, for links sent outside it (personal links in a
 * message): the address the back-office is opened at, which is the wedding's own, as proxy.ts saw
 * it (`https`, except on localhost during development).
 */
export async function siteOrigin() {
  const list = await headers();
  const host = signedForward(list)?.host ?? list.get("host") ?? "localhost";
  const name = hostname(host);
  const local = name === "localhost" || name.endsWith(".localhost") || name.startsWith("127.");
  const proto = list.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? (local ? "http" : "https");
  return `${proto}://${host}`;
}
