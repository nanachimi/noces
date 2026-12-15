import { formatHour } from "@noces/core/format";
import { localePath } from "@noces/core/i18n";
import { actionLocale, currentSite, getAccess } from "@noces/core/server";
import { siteOrigin } from "@noces/core/site-url";
import type { NextRequest } from "next/server";
import { getTranslations } from "next-intl/server";
import { celebrationIcs } from "../celebration";
import { currentContent } from "../content";

/**
 * GET /api/calendar/<celebration id>?locale=fr: "Add to my calendar", for a celebration the
 * session sees (any other: 404, as if it did not exist).
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const access = await getAccess();
  if (!access) return Response.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const celebration = access.celebrations.find((c) => c.id === id);
  if (!celebration) return new Response("Not found", { status: 404 });

  const { wedding, slug } = await currentSite();
  const locale = await actionLocale(request.nextUrl.searchParams.get("locale"));
  const t = await getTranslations({ locale, namespace: "content.calendar" });
  const body = celebrationIcs({
    wedding,
    weddingSlug: slug,
    celebration,
    entry: (await currentContent()).programme?.celebrations[id],
    locale,
    labels: { startsAt: (time) => t("startsAt", { time: formatHour(time, locale) }), timeToConfirm: t("timeToConfirm") },
    url: `${await siteOrigin()}${localePath(locale, "/programme")}#${id}`,
  });
  const name = `${slug}-${id}`.replace(/[^a-z0-9-]/g, "");
  return new Response(body, {
    headers: {
      "content-type": "text/calendar; charset=utf-8",
      "content-disposition": `attachment; filename="${name}.ics"`,
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}

