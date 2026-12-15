import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { UI_LOCALES } from "../../config/schema";
import { buildDictionary, CORE_SECTIONS, adminTranslator } from "../../admin/i18n";
import { getAdmin, loginLocale } from "../../admin/server";
import { currentSite } from "../../next/session";
import { AdminI18nProvider } from "../../admin/ui/i18n-provider";
import { LoginForm } from "./login-form";
import { cardClass } from "@noces/ui";

export const metadata: Metadata = { title: "Back-office" };

const DICTIONARY = buildDictionary(CORE_SECTIONS);
type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Back-office sign-in: one account per person. Language: `?lang=`, else the browser's. */
export default function AdminLoginPage({ searchParams }: Props) {
  return (
    <>
      <Suspense>
        <AlreadySignedIn />
      </Suspense>
      <Suspense>
        <Login searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function AlreadySignedIn() {
  if (await getAdmin()) redirect("/admin");
  return null;
}

async function Login({ searchParams }: Props) {
  const locale = await loginLocale((await searchParams).lang);
  const { wedding } = await currentSite();
  const { t } = adminTranslator(locale, wedding.timeZone);
  const [a, b] = wedding.couple.partners;
  return (
    <AdminI18nProvider messages={DICTIONARY[locale]}>
      <main className="flex min-h-dvh items-center justify-center px-4 py-12" lang={locale}>
        <div className="flex w-full max-w-sm flex-col items-center gap-8">
          <div className="text-center">
            <h1 className="font-display text-4xl">{t("login.heading")}</h1>
            <p className="mt-1 text-muted">
              {a.firstName} &amp; {b.firstName}
            </p>
          </div>
          <nav aria-label={t("login.language")} className="flex gap-1 text-sm" data-testid="login-language">
            {UI_LOCALES.map((l) => (
              <Link
                key={l}
                href={`/admin/login?lang=${l}`}
                lang={l}
                aria-current={l === locale ? "true" : undefined}
                className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-control px-3 text-xs font-semibold tracking-[0.2em] uppercase text-muted aria-[current=true]:bg-surface aria-[current=true]:text-text"
              >
                {l}
              </Link>
            ))}
          </nav>
          <div className={cardClass({}, "w-full p-6 shadow-sm")}>
            <LoginForm />
          </div>
          <p className="text-center text-sm text-muted">{t("login.noAccount")}</p>
        </div>
      </main>
    </AdminI18nProvider>
  );
}
