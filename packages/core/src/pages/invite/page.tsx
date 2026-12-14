import { wedding } from "@noces/wedding";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Suspense } from "react";
import { findPersonalLink } from "../../access/links";
import { monogram } from "../../config";
import { getDb } from "../../db/client";
import { localePath } from "../../i18n/pathnames";
import { isWeddingLocale } from "../../i18n/routing";
import { sessionContext } from "../../next/session";
import { LegalLinks } from "../../ui/legal-links";
import { openInvitation } from "./actions";

type Props = { params: Promise<{ locale: string; token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isWeddingLocale(locale)) return {};
  const t = await getTranslations({ locale, namespace: "core.invite" });
  // The token is in the address: never sent to another site.
  return { title: t("metaTitle"), robots: { index: false, follow: false }, referrer: "no-referrer" };
}

/**
 * Page of a personal link /<locale>/i/<token>, served without a session: who the link is for and
 * one button that opens the session (Server Action). Showing it changes nothing. An unknown,
 * replaced or deactivated link says so and offers the access screen.
 */
export default function InvitePage({ params }: Props) {
  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-8 bg-primary px-4 py-24 text-center text-on-primary">
      <Suspense fallback={null}>
        <Invitation params={params} />
      </Suspense>
    </main>
  );
}

async function Invitation({ params }: Props) {
  const { locale, token } = await params;
  if (!isWeddingLocale(locale)) notFound();
  setRequestLocale(locale);
  const t = await getTranslations({ locale, namespace: "core.invite" });
  // Per request: the link is read now (it may have been replaced or deactivated).
  await connection();
  const found = await findPersonalLink(getDb(), token);
  const link = found && sessionContext.levels.includes(found.level) ? found : null;
  const [a, b] = wedding.couple.partners;

  return (
    <>
      <div className="w-full max-w-[460px] border border-accent px-8 py-12 outline outline-offset-8 outline-accent/35" data-testid={link ? "invite" : "invite-invalid"}>
        <p aria-hidden="true" className="font-display text-2xl tracking-[0.3em] text-accent">
          {monogram(wedding)}
        </p>
        {link ? (
          <>
            <p className="mt-6 text-xs font-semibold tracking-[0.3em] uppercase opacity-85">{t("eyebrow")}</p>
            <h1 className="mt-3 font-display text-5xl">
              {a.firstName} &amp; {b.firstName}
            </h1>
            <p className="mt-6 font-display text-2xl" data-testid="invite-for">
              {t("for", { name: link.label })}
            </p>
            <p className="mt-4 mb-8 opacity-85">{t("text")}</p>
            <form action={openInvitation}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="token" value={token} />
              <button type="submit" className="min-h-12 border border-accent px-8 text-base tracking-[0.2em] text-on-primary uppercase transition-colors hover:bg-accent hover:text-primary focus-visible:bg-accent focus-visible:text-primary">
                {t("open")}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 className="mt-6 font-display text-4xl">{t("invalidTitle")}</h1>
            <p className="mt-4 mb-8 opacity-85">{t("invalidText")}</p>
            <Link href={localePath(locale, "/access")} className="inline-flex min-h-12 items-center border border-accent px-8 text-base tracking-[0.2em] uppercase transition-colors hover:bg-accent hover:text-primary focus-visible:bg-accent focus-visible:text-primary">
              {t("invalidCta")}
            </Link>
          </>
        )}
      </div>
      <LegalLinks locale={locale} tone="dark" />
    </>
  );
}
