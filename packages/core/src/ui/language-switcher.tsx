import { cx } from "@noces/ui";
import { getTranslations } from "next-intl/server";
import type { UiLocale } from "../config/schema";
import { LANGUAGE_NAMES } from "../i18n/locales";
import { localePath } from "../i18n/pathnames";
import { currentSite } from "../next/session";

/**
 * Links to the same page in every language of the wedding (plain links: works without JS).
 * Shown only when the wedding has more than one language.
 */
export async function LanguageSwitcher({ locale, current, tone = "light" }: { locale: string; current: string; tone?: "light" | "dark" }) {
  const languages = (await currentSite()).wedding.locales.supported;
  if (languages.length < 2) return null;
  const t = await getTranslations({ locale, namespace: "core.languageSwitcher" });
  return (
    <nav aria-label={t("label")} className="flex gap-1">
      {languages.map((lang) => (
        <a
          key={lang}
          href={localePath(lang, current)}
          hrefLang={lang}
          lang={lang}
          aria-current={lang === locale ? "true" : undefined}
          title={LANGUAGE_NAMES[lang as UiLocale]}
          className={cx(
            "inline-flex min-h-11 min-w-11 items-center justify-center rounded-control px-2 text-sm tracking-[0.15em] uppercase underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=true]:underline",
            tone === "dark" ? "text-on-primary focus-visible:outline-accent" : "text-text focus-visible:outline-accent-ink",
          )}
        >
          {lang}
        </a>
      ))}
    </nav>
  );
}
