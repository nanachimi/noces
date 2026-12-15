import { NextRequest, NextResponse } from "next/server";
import createIntlMiddleware from "next-intl/middleware";
import { cookieName } from "../access/cookies";
import { verifySessionToken } from "../access/session";
import { verifyAdminToken } from "../admin/token";
import type { Wedding } from "../config/schema";
import { internalPathname, isPublicPathname, localePath } from "../i18n/pathnames";
import { isUiLocale, weddingRouting } from "../i18n/routing";
import { resolveSite, siteBySlug } from "../tenancy/resolve";
import { forwardedHeaders, signedForward } from "./forwarded";

/*
 * The only way in (Next.js 16: `proxy.ts` replaces `middleware.ts`):
 * 0. The address gives the wedding (<slug>.<NOCES_ROOT_DOMAIN>); no wedding there: 404. Pages,
 *    actions and routes then read it from the signed request headers set here (`currentSite`),
 *    never from the address again: Next.js may hand them another host (rewrites of translated
 *    addresses, the next page rendered after a Server Action), and keeps those headers.
 * 1. /api/* and /private/*: 401 without a valid session of this wedding, except the routes listed
 *    as public.
 * 2. Pages: language routing with the wedding's languages (next-intl), then 302 to
 *    /<locale>/<access>?next=… without a session; with a session, the access screen sends to the
 *    home page (except `?ended=1`).
 * 3. Pages listed in PUBLIC_PATHNAMES (access screen, legal pages, personal links) are served
 *    without session.
 * 4. Back-office /admin (outside next-intl): an admin session of this wedding is required, else
 *    /admin/login; a guest session gives no access there.
 * Pages and routes check again (next/session.ts): defence in depth.
 */

export type ProxyOptions = {
  /** API routes served without a session (health check, signed webhooks…), exact paths. */
  publicApi?: string[];
};

const SESSION_COOKIE = cookieName("session");
const ADMIN_COOKIE = cookieName("admin");
const ADMIN_LOGIN = "/admin/login";
const isAdminPath = (pathname: string) => /^\/admin(\/|$)/.test(pathname);
const isGuardedResource = (pathname: string) => /^\/(api|private)(\/|$)/.test(pathname);

/**
 * A redirect within the wedding's own address: the host the browser asked for (already known to
 * serve this wedding), never the server's own URL, which may name another host (behind a proxy, in
 * development). Keeps the cookies set by next-intl (language) when `from` is given.
 */
function redirectTo(request: NextRequest, host: string, path: string, from?: NextResponse) {
  const proto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim() || request.nextUrl.protocol.replace(/:$/, "");
  const response = NextResponse.redirect(new URL(path, `${proto}://${host}`), 302);
  for (const cookie of from?.cookies.getAll() ?? []) response.cookies.set(cookie);
  return response;
}

const pathOf = (url: URL) => `${url.pathname}${url.search}`;

const noWedding = () => new NextResponse("Not found", { status: 404, headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" } });

export function createNocesProxy(options: ProxyOptions = {}) {
  const publicApi = new Set(options.publicApi ?? []);
  // One language router per set of languages (weddings share them).
  const routers = new Map<string, ReturnType<typeof createIntlMiddleware>>();
  const routerOf = (wedding: Wedding) => {
    const key = `${wedding.locales.default}|${wedding.locales.supported.join(",")}`;
    let router = routers.get(key);
    if (!router) routers.set(key, (router = createIntlMiddleware(weddingRouting(wedding.locales))));
    return router;
  };

  return async function proxy(request: NextRequest) {
    // The address the browser used; or, when Next.js re-enters from its own address, the one this
    // proxy signed earlier in the same request.
    const signed = signedForward(request.headers);
    const host = signed?.host ?? request.headers.get("host") ?? "";
    const site = await (signed ? siteBySlug(signed.slug) : resolveSite(host));
    if (!site) return noWedding();
    const { wedding } = site;
    const { pathname } = request.nextUrl;
    // The wedding and its address for what follows; anything the browser sent under these names is replaced.
    const forwarded = forwardedHeaders(request.headers, site.slug, host);
    const pass = () => NextResponse.next({ request: { headers: forwarded } });
    const levels = wedding.accessLevels.map((l) => l.id);
    const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value, { weddingId: site.id, levels });

    if (isGuardedResource(pathname)) {
      if (session || publicApi.has(pathname)) return pass();
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    if (isAdminPath(pathname)) {
      if (pathname.replace(/\/+$/, "") === ADMIN_LOGIN) return pass();
      if (await verifyAdminToken(request.cookies.get(ADMIN_COOKIE)?.value, site.id)) return pass();
      return redirectTo(request, host, ADMIN_LOGIN);
    }

    // A language Noces ships but this wedding does not offer: its home page in its own language.
    const first = pathname.split("/")[1];
    if (isUiLocale(first) && !wedding.locales.supported.includes(first as never)) {
      return redirectTo(request, host, localePath(wedding.locales.default, "/"));
    }

    // next-intl passes the request's headers on (rewrite or next): ours with them.
    const response = routerOf(wedding)(new NextRequest(request.url, { headers: forwarded }));
    // The page actually aimed at: target of the language redirect ("/" → "/fr"), or the path asked.
    const location = response.headers.get("location");
    const target = location ? new URL(location, request.url) : request.nextUrl;
    // The language redirect itself, made relative like ours.
    const intlRedirect = location ? redirectTo(request, host, pathOf(target), response) : null;
    const segment = target.pathname.split("/")[1];
    const locale = segment && wedding.locales.supported.includes(segment as never) ? segment : wedding.locales.default;
    const internal = internalPathname(locale, target.pathname.replace(/^\/[a-z]{2}(?=\/|$)/, "") || "/").replace(/\/+$/, "") || "/";
    const isPublic = isPublicPathname(internal);

    if (!session && !isPublic) {
      return redirectTo(request, host, `${localePath(locale, "/access")}?${new URLSearchParams({ next: pathOf(target) })}`, response);
    }
    // With a session, the access screen sends home, unless the page found the session ended
    // (code deactivated: the token is still validly signed, only the database knows).
    if (session && internal === "/access" && !target.searchParams.has("ended")) {
      return redirectTo(request, host, localePath(locale, "/"), response);
    }
    return intlRedirect ?? response;
  };
}

/** Matcher for `export const config` of the app's proxy.ts: everything but build assets and the favicon. */
export const NOCES_MATCHER = "/((?!_next/static/|_next/image$|favicon\\.ico$|icon\\.svg$|__nextjs).*)";
