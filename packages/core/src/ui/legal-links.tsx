import { getTranslations } from "next-intl/server";
import { localePath } from "../i18n/pathnames";

/** Legal notice and privacy policy, reachable from every page (access screen included). */
export async function LegalLinks({ locale, tone = "light" }: { locale: string; tone?: "light" | "dark" }) {
  const t = await getTranslations({ locale, namespace: "core.legal" });
  const link = `inline-flex min-h-11 items-center underline underline-offset-4 ${tone === "dark" ? "text-on-primary/85 hover:text-on-primary" : "text-muted hover:text-text"}`;
  return (
    <nav className="flex gap-4 text-sm">
      <a href={localePath(locale, "/legal-notice")} className={link}>
        {t("notice")}
      </a>
      <a href={localePath(locale, "/privacy")} className={link}>
        {t("privacy")}
      </a>
    </nav>
  );
}
