import { buttonClass, cardClass, containerClass, Eyebrow, Heading } from "@noces/ui";
import type { Celebration } from "@noces/core/config";
import { formatHour, formatLongDate } from "@noces/core/format";
import { requireAccess } from "@noces/core/server";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { shownVenue } from "../celebration";
import type { ProgrammeEntry } from "../config";
import { currentContent } from "../content";
import { tr } from "../text";
import { MapLinks } from "../ui/map-links";
import { PageHeader } from "../ui/page-header";
import { type PageProps, pageLocale, pageMetadata } from "./common";

export const generateMetadata = pageMetadata("content.programme");

/**
 * Programme: every celebration the session sees (decided on the server), with its date, its
 * time or "to be confirmed", its venue (the city only until confirmed), the couple's details and a
 * calendar file.
 */
export default async function ProgrammePage(props: PageProps) {
  const locale = await pageLocale(props);
  const programme = (await currentContent()).programme;
  if (!programme) notFound();
  const t = await getTranslations({ locale, namespace: "content.programme" });
  return (
    <>
      <PageHeader title={t("title")} intro={programme.intro && tr(programme.intro, locale)} locale={locale} />
      <Celebrations locale={locale} />
    </>
  );
}

async function Celebrations({ locale }: { locale: string }) {
  const access = await requireAccess(locale);
  const entries = (await currentContent()).programme?.celebrations ?? {};
  return (
    <div className={containerClass("default", "flex flex-col gap-10 py-12 sm:py-16")}>
      {access.celebrations.map((celebration) => (
        <CelebrationSection key={celebration.id} celebration={celebration} entry={entries[celebration.id]} locale={locale} />
      ))}
    </div>
  );
}

async function CelebrationSection({ celebration: c, entry, locale }: { celebration: Celebration; entry?: ProgrammeEntry; locale: string }) {
  const t = await getTranslations({ locale, namespace: "content" });
  const venue = shownVenue(c, entry);
  const title = tr(c.title, locale);
  const place = venue.confirmed ? (venue.name ?? venue.address) : venue.city;
  return (
    <article id={c.id} aria-labelledby={`${c.id}-title`} data-testid={`celebration-${c.id}`} className={cardClass({ padding: "none" }, "scroll-mt-24 overflow-hidden")}>
      <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)]">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Eyebrow className="first-letter:uppercase">
              <time dateTime={c.date}>{formatLongDate(c.date, locale)}</time>
            </Eyebrow>
            <Heading id={`${c.id}-title`}>
              {title}
            </Heading>
            <p data-testid="celebration-time" className="font-display text-xl text-text">
              {c.time ? <time dateTime={`${c.date}T${c.time}`}>{t("celebration.startsAt", { time: formatHour(c.time, locale) })}</time> : t("celebration.timeToConfirm")}
            </p>
          </div>
          {entry?.description ? <p className="max-w-[65ch] text-lg text-muted">{tr(entry.description, locale)}</p> : null}
          {entry && entry.steps.length > 0 ? (
            <section aria-labelledby={`${c.id}-steps`} className="flex flex-col gap-3">
              <Heading level={3} id={`${c.id}-steps`}>
                {t("programme.stepsTitle")}
              </Heading>
              <ol className="flex flex-col border-l border-border" data-testid="celebration-steps">
                {entry.steps.map((step, i) => (
                  <li key={i} className="relative flex flex-col gap-1 py-2 pl-6">
                    <span aria-hidden="true" className="absolute top-4 -left-[5px] size-2.5 rotate-45 bg-accent" />
                    <p className="font-semibold text-text">
                      {step.time ? (
                        <time dateTime={step.time} className="mr-2 text-accent-ink tabular-nums">
                          {formatHour(step.time, locale)}
                        </time>
                      ) : null}
                      {tr(step.title, locale)}
                    </p>
                    {step.text ? <p className="text-muted">{tr(step.text, locale)}</p> : null}
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
          {entry?.dressCode ? (
            <section aria-labelledby={`${c.id}-dress`} className="flex flex-col gap-2">
              <Heading level={3} id={`${c.id}-dress`}>
                {t("programme.dressCode")}
              </Heading>
              <p className="max-w-[65ch] text-muted">{tr(entry.dressCode, locale)}</p>
            </section>
          ) : null}
        </div>

        <aside className="flex flex-col gap-6 md:border-l md:border-border md:pl-8">
          <div data-testid="celebration-venue" className="flex flex-col gap-2">
            <Eyebrow>{t("celebration.venueLabel")}</Eyebrow>
            {venue.confirmed ? (
              <>
                {venue.name ? <p className="font-semibold text-text">{venue.name}</p> : null}
                <address className="text-muted not-italic">
                  <span className="block">{venue.address}</span>
                  <span className="block">
                    {venue.city}, {venue.country}
                  </span>
                </address>
                <MapLinks query={venue.mapQuery} place={place ?? venue.city} locale={locale} />
              </>
            ) : (
              <>
                <p className="font-semibold text-text">
                  {venue.city}, {venue.country}
                </p>
                <p className="text-sm text-muted">{t("celebration.venueToConfirm")}</p>
              </>
            )}
          </div>
          <div className="flex flex-col items-start gap-2" data-testid="celebration-calendar">
            <a href={`/api/calendar/${c.id}?locale=${locale}`} download className={buttonClass()}>
              {t("programme.addToCalendar")}
              <span className="sr-only"> · {title}</span>
            </a>
            <p className="text-sm text-muted">{t(c.time ? "programme.addToCalendarHint" : "programme.addToCalendarAllDay")}</p>
          </div>
        </aside>
      </div>
    </article>
  );
}
