import { modules, wedding } from "@noces/wedding";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";
import { pickText, type UiLocale } from "../../config";
import { INTL_LOCALE } from "../../i18n/locales";
import { localePath } from "../../i18n/pathnames";
import { isWeddingLocale } from "../../i18n/routing";
import { LanguageSwitcher } from "../../ui/language-switcher";
import { LegalLinks } from "../../ui/legal-links";

type Props = { params: Promise<{ locale: string }> };
type Kind = "notice" | "privacy";

/** What the wedding's modules store about guests (module.site.privacy). */
const MODULE_PRIVACY = modules.flatMap((m) => m.site?.privacy ?? []);

/** Values of the legal texts, all from wedding.config.ts. */
function values(locale: string) {
  const { legal, privacy } = wedding;
  return {
    publisher: legal.publisher,
    email: legal.contactEmail,
    hosting: legal.hosting,
    region: pickText(legal.databaseRegion, locale, wedding.locales.default),
    days: privacy.accessLogRetentionDays,
    date: new Intl.DateTimeFormat(INTL_LOCALE[locale as UiLocale], { dateStyle: "long", timeZone: "UTC" }).format(new Date(`${legal.deletionDate}T12:00:00Z`)),
  };
}

export function legalMetadata(kind: Kind) {
  return async ({ params }: Props): Promise<Metadata> => {
    const { locale } = await params;
    if (!isWeddingLocale(locale)) return {};
    const t = await getTranslations({ locale, namespace: `core.legalPages.${kind}` });
    return { title: t("title"), robots: { index: false, follow: false } };
  };
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="font-display text-2xl">{title}</h2>
      {children}
    </section>
  );
}

/**
 * Legal notice and privacy page: public (before the code too), no date nor place of the wedding,
 * every value read from wedding.config.ts. Modules add what they store to the privacy page.
 */
export function legalPage(kind: Kind) {
  return async function LegalPage({ params }: Props) {
    const { locale } = await params;
    if (!isWeddingLocale(locale)) notFound();
    setRequestLocale(locale);
    const t = await getTranslations({ locale, namespace: "core.legalPages" });
    const all = await getTranslations({ locale });
    const v = values(locale);
    const current = kind === "notice" ? "/legal-notice" : "/privacy";
    return (
      <main className="mx-auto flex max-w-[65ch] flex-col gap-8 px-4 py-12">
        <div className="flex items-center justify-between gap-4">
          <a href={localePath(locale, "/")} className="inline-flex min-h-11 items-center underline underline-offset-4">
            ← {t("back")}
          </a>
          <LanguageSwitcher locale={locale} current={current} />
        </div>
        <h1 className="font-display text-4xl">{t(`${kind}.title`)}</h1>
        {kind === "notice" ? (
          <>
            <Section title={t("notice.publisherTitle")}>
              <p>{t("notice.publisherText", v)}</p>
            </Section>
            <Section title={t("notice.hostingTitle")}>
              <p>{t("notice.hostingText", v)}</p>
            </Section>
            <Section title={t("notice.builtTitle")}>
              <p>{t("notice.builtText")}</p>
            </Section>
            <Section title={t("notice.propertyTitle")}>
              <p>{t("notice.propertyText")}</p>
            </Section>
          </>
        ) : (
          <>
            <p>{t("privacy.intro")}</p>
            <Section title={t("privacy.whoTitle")}>
              <p>{t("privacy.whoText", v)}</p>
            </Section>
            <Section title={t("privacy.whatTitle")}>
              <ul className="flex list-disc flex-col gap-2 pl-5">
                <li>{t("privacy.attempts", v)}</li>
                <li>{t("privacy.names")}</li>
                <li>{t("privacy.cookies")}</li>
                {MODULE_PRIVACY.map((key) => (
                  <li key={key}>{all(key, v)}</li>
                ))}
                <li>{t("privacy.admins")}</li>
              </ul>
            </Section>
            <Section title={t("privacy.whereTitle")}>
              <p>{t("privacy.whereText", v)}</p>
            </Section>
            <Section title={t("privacy.howLongTitle")}>
              <p>{t("privacy.howLongText", v)}</p>
            </Section>
            <Section title={t("privacy.rightsTitle")}>
              <p>{t("privacy.rightsText", v)}</p>
            </Section>
          </>
        )}
        <LegalLinks locale={locale} />
      </main>
    );
  };
}
