import { monogram, themeStyle } from "@noces/core/config";
import { isUiLocale, routing } from "@noces/core/i18n";
import { currentSite } from "@noces/core/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const { wedding } = await currentSite();
  return {
    title: { default: monogram(wedding), template: `%s · ${monogram(wedding)}` },
    // A private site: never indexed.
    robots: { index: false, follow: false },
  };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const { wedding } = await currentSite();
  if (!isUiLocale(locale) || !wedding.locales.supported.includes(locale as never)) notFound();
  setRequestLocale(locale);
  return (
    // Theme colours of the wedding (checked for contrast when its configuration is saved).
    <html lang={locale} style={themeStyle(wedding.theme.colors) as CSSProperties}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
