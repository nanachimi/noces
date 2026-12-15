import { cx } from "@noces/ui";
import { getTranslations } from "next-intl/server";
import { localePath } from "../i18n/pathnames";

/** Legal notice and privacy policy, reachable from every page (access screen included). */
export async function LegalLinks({ locale, tone = "light" }: { locale: string; tone?: "light" | "dark" }) {
  const t = await getTranslations({ locale, namespace: "core.legal" });
  const link = cx(
    "inline-flex min-h-11 items-center underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2",
    tone === "dark" ? "text-on-primary focus-visible:outline-accent" : "text-muted hover:text-text focus-visible:outline-accent-ink",
  );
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
