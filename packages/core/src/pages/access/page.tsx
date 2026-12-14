import { wedding } from "@noces/wedding";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { monogram } from "../../config";
import { isWeddingLocale } from "../../i18n/routing";
import { LanguageSwitcher } from "../../ui/language-switcher";
import { LegalLinks } from "../../ui/legal-links";
import { Gate } from "./gate";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isWeddingLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "core.access" });
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

/**
 * Access screen /<locale>/<access>: nothing about the wedding before the code (no date, no
 * place: anyone may be looking), only the monogram and the form. Static page, usable without JS.
 */
export default async function AccessPage({ params }: Props) {
  const { locale } = await params;
  if (!isWeddingLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "core.access" });
  const messages = await getMessages();

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-8 bg-primary px-4 py-24 text-center text-on-primary">
      <div className="absolute top-3 right-3">
        <LanguageSwitcher locale={locale} current="/access" tone="dark" />
      </div>
      <div className="w-full max-w-[460px] border border-accent px-8 py-12 outline outline-offset-8 outline-accent/35">
        <p aria-hidden="true" className="font-display text-2xl tracking-[0.3em] text-accent">
          {monogram(wedding)}
        </p>
        <h1 className="mt-3 mb-2 font-display text-4xl">{t("title")}</h1>
        <p className="mb-7 opacity-85">{t("intro")}</p>
        <NextIntlClientProvider messages={{ core: { access: (messages.core as Record<string, unknown>).access } }}>
          <Gate locale={locale} />
        </NextIntlClientProvider>
      </div>
      <LegalLinks locale={locale} tone="dark" />
    </main>
  );
}
