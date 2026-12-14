import { wedding } from "@noces/wedding";
import { type NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { cookieName } from "../access/cookies";
import { verifySessionToken } from "../access/session";
import { internalPathname, localePath, PUBLIC_PATHNAMES } from "../i18n/pathnames";
import { isWeddingLocale, routing } from "../i18n/routing";

/*
 * The only way in (Next.js 16: `proxy.ts` replaces `middleware.ts`):
 * 1. /api/* and /private/*: 401 without a valid session, except the routes listed as public.
 * 2. Pages: language routing (next-intl), then 302 to /<locale>/<access>?next=… without a
 *    session; with a session, the access screen sends to the home page.
 * 3. Pages listed in PUBLIC_PATHNAMES (access screen, legal pages) are served without session.
 * Pages and routes check again (next/session.ts): defence in depth.
 */

export type ProxyOptions = {
  /** API routes served without a session (health check, signed webhooks…), exact paths. */
  publicApi?: string[];
};

const SESSION_COOKIE = cookieName(wedding.id, "session");
const levels = wedding.accessLevels.map((l) => l.id);
const isGuardedResource = (pathname: string) => /^\/(api|private)(\/|$)/.test(pathname);

function localeOf(pathname: string) {
  const segment = pathname.split("/")[1];
  return isWeddingLocale(segment) ? segment : routing.defaultLocale;
}

/** A redirect that keeps the cookies set by next-intl (language). */
function redirectKeeping(url: URL, from: NextResponse) {
  const response = NextResponse.redirect(url, 302);
  for (const cookie of from.cookies.getAll()) response.cookies.set(cookie);
  return response;
}

export function createNocesProxy(options: ProxyOptions = {}) {
  const handleI18n = createIntlMiddleware(routing);
  const publicApi = new Set(options.publicApi ?? []);

  return async function proxy(request: NextRequest) {
    const { pathname } = request.nextUrl;
    const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, { weddingId: wedding.id, levels });

    if (isGuardedResource(pathname)) {
      if (session || publicApi.has(pathname)) return NextResponse.next();
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const response = handleI18n(request);
    // The page actually aimed at: target of the language redirect ("/" → "/fr"), or the path asked.
    const location = response.headers.get("location");
    const target = location ? new URL(location, request.url) : request.nextUrl;
    const locale = localeOf(target.pathname);
    const internal = internalPathname(locale, target.pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/").replace(/\/+$/, "") || "/";
    const isPublic = (PUBLIC_PATHNAMES as readonly string[]).includes(internal);

    if (!session && !isPublic) {
      const url = new URL(localePath(locale, "/access"), request.url);
      url.searchParams.set("next", `${target.pathname}${target.search}`);
      return redirectKeeping(url, response);
    }
    if (session && internal === "/access") return redirectKeeping(new URL(localePath(locale, "/"), request.url), response);
    return response;
  };
}

/** Matcher for `export const config` of the app's proxy.ts: everything but build assets and the favicon. */
export const NOCES_MATCHER = "/((?!_next/static/|_next/image$|favicon\\.ico$|icon\\.svg$|__nextjs).*)";
