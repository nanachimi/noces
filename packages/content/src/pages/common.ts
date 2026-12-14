import { isWeddingLocale } from "@noces/core/i18n";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";

export type PageProps = { params: Promise<{ locale: string }> };

/** The page's language, or 404 for a language the wedding does not offer. */
export async function pageLocale({ params }: PageProps) {
  const { locale } = await params;
  if (!isWeddingLocale(locale)) notFound();
  setRequestLocale(locale);
  return locale;
}

/** `generateMetadata` of a page: its title, never indexed. */
export function pageMetadata(namespace: string, title?: (locale: string) => string | undefined) {
  return async ({ params }: PageProps): Promise<Metadata> => {
    const { locale } = await params;
    if (!isWeddingLocale(locale)) return {};
    const t = await getTranslations({ locale, namespace });
    return { title: title?.(locale) ?? t("metaTitle"), robots: { index: false, follow: false } };
  };
}
