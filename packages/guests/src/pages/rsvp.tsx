import { type Celebration, pickText, type UiLocale } from "@noces/core/config";
import { getDb } from "@noces/core/db";
import { formatDate, formatLongDate } from "@noces/core/format";
import { INTL_LOCALE, isWeddingLocale, localePath } from "@noces/core/i18n";
import { requireAccess } from "@noces/core/server";
import { wedding } from "@noces/wedding";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { type ReactNode, Suspense } from "react";
import { rsvpCelebrations } from "../config";
import { canAnswer } from "../module";
import { rsvpClosed } from "../rsvp/model";
import { type HouseholdPerson, householdOfCode, peopleOf } from "../rsvp/store";
import { RsvpForm, type RsvpFormRow } from "./rsvp-form";

type Props = { params: Promise<{ locale: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Pick<Props, "params">): Promise<Metadata> {
  const { locale } = await params;
  if (!isWeddingLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "guests.rsvp" });
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

const container = "mx-auto w-full max-w-3xl px-4";

/**
 * The answer page /<locale>/rsvp: for a personal link, who comes to each celebration of its level
 * that asks for an answer. Once answered: what was sent, changeable until the deadline. A
 * collective code is told to use its personal link. Rendered per request (session).
 */
export default function RsvpPage({ params, searchParams }: Props) {
  return (
    <Suspense fallback={null}>
      <Rsvp params={params} searchParams={searchParams} />
    </Suspense>
  );
}

function Header({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className={`${container} flex flex-col gap-4 py-12 sm:py-16`}>
        <h1 className="font-display text-4xl text-text sm:text-5xl">{title}</h1>
        {children}
      </div>
    </header>
  );
}

async function Rsvp({ params, searchParams }: Props) {
  const { locale } = await params;
  if (!isWeddingLocale(locale)) notFound();
  setRequestLocale(locale);
  const access = await requireAccess(locale);
  const query = await searchParams;
  const t = await getTranslations({ locale, namespace: "guests.rsvp" });
  const db = getDb();
  const household = canAnswer(access) ? await householdOfCode(db, access.codeId) : null;
  const deadline = wedding.rsvp?.deadline;

  if (!household || !deadline) {
    return (
      <Header title={t("title")}>
        <p className="max-w-[65ch] text-lg text-muted" data-testid="rsvp-unavailable">
          {access.kind === "personal" ? t("nothingToAnswer") : t("personalOnly")}
        </p>
      </Header>
    );
  }

  const celebrations = rsvpCelebrations(access.celebrations);
  const people = await peopleOf(db, [household.id]);
  const closed = rsvpClosed(deadline, wedding.timeZone, new Date());
  const answeredAt = household.answeredAt;
  const editing = query.edit === "1" && !closed;
  const saved = query.saved === "1";
  const deadlineText = formatDate(deadline, locale);
  const title = (c: Celebration) => pickText(c.title, locale, wedding.locales.default);

  const rowOf = (p: HouseholdPerson): RsvpFormRow => ({
    id: p.id,
    firstName: p.firstName,
    lastName: p.lastName,
    isChild: p.isChild,
    attending: Object.fromEntries(celebrations.map((c) => [c.id, answeredAt && p.attending[c.id] !== undefined ? (p.attending[c.id] ? "yes" : "no") : ""])),
  });
  const knownAdults = people.filter((p) => !p.isChild).map(rowOf);
  const empty: RsvpFormRow = { id: "", firstName: "", lastName: "", isChild: false, attending: {} };
  const adults = [...knownAdults, ...Array.from({ length: Math.max(0, household.adults - knownAdults.length) }, () => empty)];
  const kids = people.filter((p) => p.isChild).map(rowOf);
  const messages = await getMessages();
  const guestsMessages = (messages.guests as Record<string, unknown>).rsvp;

  return (
    <>
      <Header title={t("title")}>
        <p className="max-w-[65ch] text-lg text-muted">{t("intro")}</p>
        <p className="max-w-[65ch] font-semibold text-text" data-testid="rsvp-deadline">
          {closed ? t("closed", { date: deadlineText }) : t("deadline", { date: deadlineText })}
        </p>
      </Header>
      <div className={`${container} flex flex-col gap-8 py-10`}>
        {saved && answeredAt ? (
          <p role="status" className="rounded-2xl border-2 border-accent bg-surface p-5 text-lg font-semibold text-text" data-testid="rsvp-saved">
            {t("saved")}
          </p>
        ) : null}

        {answeredAt && !editing ? (
          <section className="flex flex-col gap-5" data-testid="rsvp-summary">
            <h2 className="font-display text-3xl text-text">{t("summaryTitle")}</h2>
            <ul className="flex flex-col gap-4">
              {celebrations.map((c) => {
                const coming = people.filter((p) => p.attending[c.id] === true);
                return (
                  <li key={c.id} className="rounded-2xl border border-border bg-surface p-5">
                    <p className="font-semibold text-text">{t("attendLegend", { celebration: title(c), date: formatLongDate(c.date, locale) })}</p>
                    <p className="mt-1 text-muted">
                      {coming.length > 0
                        ? new Intl.ListFormat(INTL_LOCALE[locale as UiLocale], { type: "conjunction" }).format(
                            coming.map((p) => `${p.firstName} ${p.lastName}`.trim() + (p.isChild ? ` (${t("childMark")})` : "")),
                          )
                        : t("nobody")}
                    </p>
                  </li>
                );
              })}
            </ul>
            <p className="text-muted">
              {t("answeredOn", { date: new Intl.DateTimeFormat(INTL_LOCALE[locale as UiLocale], { dateStyle: "long", timeZone: wedding.timeZone }).format(answeredAt) })}
              {closed ? null : ` ${t("editUntil", { date: deadlineText })}`}
            </p>
            {closed ? null : (
              <div>
                <Link
                  href={localePath(locale, "/rsvp?edit=1")}
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary px-5 text-sm font-semibold text-text transition-colors hover:bg-primary hover:text-on-primary motion-reduce:transition-none"
                >
                  {t("edit")}
                </Link>
              </div>
            )}
          </section>
        ) : closed ? null : (
          <NextIntlClientProvider messages={{ guests: { rsvp: guestsMessages } }}>
            <RsvpForm
              locale={locale}
              celebrations={celebrations.map((c) => ({ id: c.id, title: title(c), legend: t("attendLegend", { celebration: title(c), date: formatLongDate(c.date, locale) }) }))}
              adults={adults}
              kids={kids}
              adultsMax={household.adults}
              childrenMax={household.children}
            />
          </NextIntlClientProvider>
        )}
      </div>
    </>
  );
}
