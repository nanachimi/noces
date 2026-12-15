import { BackLink, containerClass, Heading } from "@noces/ui";
import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { pickText, type UiLocale, type Wedding } from "../../config";
import { INTL_LOCALE } from "../../i18n/locales";
import { localePath } from "../../i18n/pathnames";
import { isUiLocale } from "../../i18n/routing";
import { requireLocale } from "../../next/session";
import { moduleContext } from "../../tenancy/site";
import { LanguageSwitcher } from "../../ui/language-switcher";
import { LegalLinks } from "../../ui/legal-links";

type Props = { params: Promise<{ locale: string }> };
type Kind = "notice" | "privacy";

/** Values of the legal texts, all from the wedding's configuration. */
function values(wedding: Wedding, locale: string) {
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
    if (!isUiLocale(locale)) return {};
    const t = await getTranslations({ locale, namespace: `core.legalPages.${kind}` });
    return { title: t("title"), robots: { index: false, follow: false } };
  };
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <Heading level={2} size="subsection">
        {title}
      </Heading>
      {children}
    </section>
  );
}

/**
 * Legal notice and privacy page: public (before the code too), no date nor place of the wedding,
 * every value read from the wedding's configuration. Its modules add what they store to the privacy
 * page.
 */
export function legalPage(kind: Kind) {
  return async function LegalPage({ params }: Props) {
    const { locale } = await params;
    const site = await requireLocale(locale);
    const t = await getTranslations({ locale, namespace: "core.legalPages" });
    const all = await getTranslations({ locale });
    const v = values(site.wedding, locale);
    // What the wedding's modules store about guests (module.site.privacy).
    const modulePrivacy = site.modules.flatMap((enabled) => enabled.module.site?.privacy?.(moduleContext(site, enabled)) ?? []);
    const current = kind === "notice" ? "/legal-notice" : "/privacy";
    return (
      <main className={containerClass("prose", "flex flex-col gap-8 py-12")}>
        <div className="flex items-center justify-between gap-4">
          <BackLink href={localePath(locale, "/")} className="mb-0">
            {t("back")}
          </BackLink>
          <LanguageSwitcher locale={locale} current={current} />
        </div>
        <Heading level={1} size="page">
          {t(`${kind}.title`)}
        </Heading>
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
                {modulePrivacy.map((key) => (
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
