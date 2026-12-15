import type { Metadata } from "next";
import { Card, Heading, Text } from "@noces/ui";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { monogram } from "../../config";
import { isUiLocale } from "../../i18n/routing";
import { requireLocale } from "../../next/session";
import { LanguageSwitcher } from "../../ui/language-switcher";
import { LegalLinks } from "../../ui/legal-links";
import { Gate } from "./gate";

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isUiLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "core.access" });
  return { title: t("metaTitle"), robots: { index: false, follow: false } };
}

/**
 * Access screen /<locale>/<access>: nothing about the wedding before the code (no date, no
 * place: anyone may be looking), only the monogram and the form. Usable without JS.
 */
export default async function AccessPage({ params }: Props) {
  const { locale } = await params;
  const { wedding } = await requireLocale(locale);
  const t = await getTranslations({ locale, namespace: "core.access" });
  const messages = await getMessages();

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-8 bg-primary px-4 py-24 text-center text-on-primary">
      <div className="absolute top-3 right-3">
        <LanguageSwitcher locale={locale} current="/access" tone="dark" />
      </div>
      <Card tone="framed" padding="lg" className="w-full max-w-[460px]">
        <p aria-hidden="true" className="font-display text-2xl tracking-[0.3em] text-accent">
          {monogram(wedding)}
        </p>
        <Heading level={1} size="page" className="mt-3 mb-2">
          {t("title")}
        </Heading>
        <Text className="mb-7">{t("intro")}</Text>
        <NextIntlClientProvider messages={{ core: { access: (messages.core as Record<string, unknown>).access } }}>
          <Gate locale={locale} />
        </NextIntlClientProvider>
      </Card>
      <LegalLinks locale={locale} tone="dark" />
    </main>
  );
}
