import type { Metadata } from "next";
import { ButtonLink, Card, Button, Eyebrow, Heading, Text } from "@noces/ui";
import { connection } from "next/server";
import { getTranslations } from "next-intl/server";
import { Suspense } from "react";
import { findPersonalLink } from "../../access/links";
import { monogram } from "../../config";
import { localePath } from "../../i18n/pathnames";
import { isUiLocale } from "../../i18n/routing";
import { requireLocale, sessionContext, weddingDb } from "../../next/session";
import { LegalLinks } from "../../ui/legal-links";
import { openInvitation } from "./actions";

type Props = { params: Promise<{ locale: string; token: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isUiLocale(locale)) return {};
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
  const site = await requireLocale(locale);
  const { wedding } = site;
  const t = await getTranslations({ locale, namespace: "core.invite" });
  // Per request: the link is read now (it may have been replaced or deactivated).
  await connection();
  const found = await weddingDb((db) => findPersonalLink(db, token));
  const link = found && sessionContext(site).levels.includes(found.level) ? found : null;
  const [a, b] = wedding.couple.partners;

  return (
    <>
      <Card tone="framed" padding="lg" className="w-full max-w-[460px]" data-testid={link ? "invite" : "invite-invalid"}>
        <p aria-hidden="true" className="font-display text-2xl tracking-[0.3em] text-accent">
          {monogram(wedding)}
        </p>
        {link ? (
          <>
            <Eyebrow tone="inherit" className="mt-6 tracking-[0.3em]">
              {t("eyebrow")}
            </Eyebrow>
            <Heading level={1} size="title" className="mt-3">
              {a.firstName} &amp; {b.firstName}
            </Heading>
            <p className="mt-6 font-display text-2xl" data-testid="invite-for">
              {t("for", { name: link.label })}
            </p>
            <Text className="mt-4 mb-8">{t("text")}</Text>
            <form action={openInvitation}>
              <input type="hidden" name="locale" value={locale} />
              <input type="hidden" name="token" value={token} />
              <Button type="submit" variant="framed" size="lg">
                {t("open")}
              </Button>
            </form>
          </>
        ) : (
          <>
            <Heading level={1} size="page" className="mt-6">
              {t("invalidTitle")}
            </Heading>
            <Text className="mt-4 mb-8">{t("invalidText")}</Text>
            <ButtonLink href={localePath(locale, "/access")} variant="framed" size="lg">
              {t("invalidCta")}
            </ButtonLink>
          </>
        )}
      </Card>
      <LegalLinks locale={locale} tone="dark" />
    </>
  );
}
