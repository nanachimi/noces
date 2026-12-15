import Link from "next/link";
import { getTranslations } from "next-intl/server";
import type { ReactNode } from "react";
import { monogram, type UiLocale } from "../../config";
import { formatDateList } from "../../i18n/format";
import { LANGUAGE_NAMES } from "../../i18n/locales";
import { localePath, PATHNAMES } from "../../i18n/pathnames";
import { requireAccess, requireLocale } from "../../next/session";
import { moduleContext } from "../../tenancy/site";
import { LegalLinks } from "../../ui/legal-links";
import { SignOutButton } from "../../ui/sign-out-button";
import { SiteNav } from "../../ui/site-nav";

type Props = { children: ReactNode; params: Promise<{ locale: string }> };

/**
 * Layout of the guest site (every page behind the code): skip link, header with the menu of the
 * session, content, footer. The menu and the dates depend on the wedding's modules and the
 * session's access level: rendered per request.
 */
export default async function SiteLayout({ children, params }: Props) {
  const { locale } = await params;
  await requireLocale(locale);
  const t = await getTranslations({ locale, namespace: "core.site" });
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-3 focus:text-on-primary"
      >
        {t("skipToContent")}
      </a>
      {/* Rendered before anything is sent: a missing session redirects and a missing page answers 404 with their real status. */}
      <Shell locale={locale}>{children}</Shell>
    </div>
  );
}

async function Shell({ locale, children }: { locale: string; children: ReactNode }) {
  const site = await requireLocale(locale);
  const { wedding } = site;
  const access = await requireAccess(locale);
  const t = await getTranslations({ locale });
  const [a, b] = wedding.couple.partners;
  const couple = `${a.firstName} & ${b.firstName}`;
  // Home, then the menu entries of the modules the wedding enabled that have something for the session.
  const moduleEntries = site.modules.flatMap((enabled) => (enabled.module.site?.nav ?? []).filter((item) => item.visible?.(access, moduleContext(site, enabled)) ?? true));
  const entries = [{ href: "/", label: "core.site.home", emphasis: false }, ...moduleEntries].map((item) => ({
    href: localePath(locale, item.href),
    label: t(item.label),
    emphasis: item.emphasis ?? false,
  }));
  const languages = wedding.locales.supported.map((code) => ({ code, name: LANGUAGE_NAMES[code as UiLocale] }));
  const signOut = <SignOutButton locale={locale} className="inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4 hover:text-text" />;

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-border bg-background/95 backdrop-blur">
        <div className="relative mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4">
          <Link href={localePath(locale, "/")} className="inline-flex min-h-11 items-center font-display text-xl tracking-[0.2em] text-text">
            <span aria-hidden="true">{monogram(wedding)}</span>
            <span className="sr-only">{t("core.site.homeOf", { couple })}</span>
          </Link>
          <SiteNav
            locale={locale}
            entries={entries}
            languages={languages}
            table={PATHNAMES}
            labels={{ nav: t("core.site.navLabel"), menu: t("core.site.menu"), languages: t("core.languageSwitcher.label") }}
            signOut={signOut}
          />
        </div>
      </header>
      <main id="content" tabIndex={-1} className="flex-1 outline-none">
        {children}
      </main>
      <footer className="bg-primary text-on-primary">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-12 text-center">
          <p aria-hidden="true" className="font-display text-3xl tracking-[0.2em] text-accent">
            {monogram(wedding)}
          </p>
          <p className="font-display text-2xl">{couple}</p>
          {access.celebrations.length > 0 ? <p data-testid="footer-dates">{formatDateList(access.celebrations.map((c) => c.date), locale)}</p> : null}
          <LegalLinks locale={locale} tone="dark" />
          <SignOutButton locale={locale} className="inline-flex min-h-11 items-center text-sm text-on-primary/85 underline underline-offset-4 hover:text-on-primary" />
        </div>
      </footer>
    </>
  );
}
