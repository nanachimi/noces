import { monogram, themeStyle } from "@noces/core/config";
import { isWeddingLocale, routing } from "@noces/core/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import type { CSSProperties, ReactNode } from "react";
import { wedding } from "@/wedding.config";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: { default: monogram(wedding), template: `%s · ${monogram(wedding)}` },
  // A private site: never indexed.
  robots: { index: false, follow: false },
};

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isWeddingLocale(locale)) notFound();
  setRequestLocale(locale);
  return (
    // Theme colours of wedding.config.ts (checked for contrast at start-up).
    <html lang={locale} style={themeStyle(wedding.theme.colors) as CSSProperties}>
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
