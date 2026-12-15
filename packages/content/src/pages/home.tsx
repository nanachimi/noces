import { formatDateList, formatHour, formatLongDate } from "@noces/core/format";
import { localePath } from "@noces/core/i18n";
import { currentSite, requireAccess } from "@noces/core/server";
import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { currentContent } from "../content";
import { PrivateImage } from "../images/private-image";
import { CONTENT_PAGES } from "../module";
import { tr } from "../text";
import { ui } from "../ui/classes";
import { type ContentPage, visiblePages } from "../visibility";
import { type PageProps, pageLocale } from "./common";

const couple = async () => (await currentSite()).wedding.couple.partners.map((p) => p.firstName).join(" & ");

export async function generateMetadata(): Promise<Metadata> {
  return { title: { absolute: await couple() }, robots: { index: false, follow: false } };
}

/**
 * Home page: the couple, the dates and cities of the celebrations the session sees, each
 * celebration in short, then the other pages that have something for this session.
 */
export default async function HomePage(props: PageProps) {
  const locale = await pageLocale(props);
  return <Home locale={locale} />;
}

async function Home({ locale }: { locale: string }) {
  const access = await requireAccess(locale);
  const content = await currentContent();
  const t = await getTranslations({ locale, namespace: "content" });
  const cities = [...new Set(access.celebrations.map((c) => c.venue.city))];
  const pages = visiblePages(content, access.celebrations);
  const explore = (["info", "faq", "gallery", "story"] as const).filter((page) => pages[page]);
  const label = (page: ContentPage) => (page === "story" && content.story ? tr(content.story.title, locale) : t(`nav.${page}`));

  return (
    <>
      <section className="bg-primary text-on-primary">
        <div className={`${ui.container} flex flex-col items-center gap-5 py-20 text-center sm:py-28`}>
          <p className="text-xs font-semibold tracking-[0.3em] uppercase">{t("home.eyebrow")}</p>
          <h1 className="font-display text-5xl sm:text-7xl">{await couple()}</h1>
          <div aria-hidden="true" className="h-px w-24 bg-accent" />
          {access.celebrations.length > 0 ? (
            <p data-testid="home-dates" className="font-display text-2xl">
              {formatDateList(
                access.celebrations.map((c) => c.date),
                locale,
              )}
            </p>
          ) : null}
          {cities.length > 0 ? <p className="tracking-[0.15em] uppercase">{cities.join(" · ")}</p> : null}
          {content.home.intro ? <p className="mt-4 max-w-[55ch] text-lg">{tr(content.home.intro, locale)}</p> : null}
        </div>
      </section>

      {content.home.cover ? (
        <div className={`${ui.container} -mt-px pt-10`}>
          <PrivateImage
            file={content.home.cover.file}
            alt={tr(content.home.cover.alt, locale)}
            position={content.home.cover.position}
            sizes="(min-width: 1024px) 992px, 100vw"
            priority
            imgClassName="aspect-[16/9] w-full rounded-2xl object-cover"
          />
        </div>
      ) : null}

      {access.celebrations.length > 0 ? (
        <section aria-labelledby="celebrations-title" className={`${ui.container} flex flex-col gap-6 py-14`}>
          <h2 id="celebrations-title" className={ui.h2}>
            {t("home.celebrationsTitle")}
          </h2>
          <ul data-testid="celebrations" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {access.celebrations.map((c) => (
              <li key={c.id} className={`${ui.card} flex flex-col gap-2 p-6`}>
                <p className={`${ui.eyebrow} first-letter:uppercase`}>{formatLongDate(c.date, locale)}</p>
                <h3 className={ui.h3}>{tr(c.title, locale)}</h3>
                <p className="text-muted">
                  {c.time ? t("celebration.startsAt", { time: formatHour(c.time, locale) }) : t("celebration.timeToConfirm")} · {c.venue.city}
                </p>
              </li>
            ))}
          </ul>
          {pages.programme ? (
            <p>
              <Link href={localePath(locale, CONTENT_PAGES.programme.path)} className={ui.primaryButton}>
                {t("home.seeProgramme")}
              </Link>
            </p>
          ) : null}
        </section>
      ) : null}

      {explore.length > 0 ? (
        <section aria-labelledby="explore-title" className="border-t border-border bg-surface">
          <div className={`${ui.container} flex flex-col gap-6 py-14`}>
            <h2 id="explore-title" className={ui.h2}>
              {t("home.exploreTitle")}
            </h2>
            <ul className="grid gap-4 sm:grid-cols-2">
              {explore.map((page) => (
                <li key={page}>
                  <Link
                    href={localePath(locale, CONTENT_PAGES[page].path)}
                    className="flex h-full flex-col gap-1 rounded-2xl border border-border bg-background p-6 transition-colors hover:border-primary motion-reduce:transition-none"
                  >
                    <span className={ui.h3}>{label(page)}</span>
                    <span className="text-muted">{t(`home.pages.${page}`)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}
