import { pickText } from "@noces/core/config";
import { requireAccess } from "@noces/core/server";
import { LanguageSwitcher, SignOutButton } from "@noces/core/ui";
import { setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { wedding } from "@/wedding.config";

/*
 * Temporary home page of the demo: what the session may see, decided on the server. The real
 * pages come with the content modules (phase 2).
 */
async function Celebrations({ locale }: { locale: string }) {
  const access = await requireAccess(locale);
  return (
    <ul data-testid="celebrations" className="flex flex-col gap-2">
      {access.celebrations.map((c) => (
        <li key={c.id}>
          {pickText(c.title, locale, wedding.locales.default)} · {c.date} · {c.venue.city}
        </li>
      ))}
    </ul>
  );
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const [a, b] = wedding.couple.partners;
  return (
    <main className="mx-auto flex max-w-2xl flex-col gap-6 px-4 py-16">
      <div className="flex justify-end gap-4">
        <LanguageSwitcher locale={locale} current="/" />
        <SignOutButton locale={locale} />
      </div>
      <h1 className="font-display text-4xl">
        {a.firstName} &amp; {b.firstName}
      </h1>
      <Suspense>
        <Celebrations locale={locale} />
      </Suspense>
    </main>
  );
}
