import { containerClass, Heading } from "@noces/ui";
import { requireAccess } from "@noces/core/server";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { currentContent } from "../content";
import { tr } from "../text";
import { Blocks } from "../ui/blocks";
import { PageHeader } from "../ui/page-header";
import { visibleFaq } from "../visibility";
import { type PageProps, pageLocale, pageMetadata } from "./common";

export const generateMetadata = pageMetadata("content.faq");

/**
 * Frequently asked questions: the sections and questions of the session (filtered on the
 * server), numbered in reading order, each answer in a disclosure that works without JavaScript.
 */
export default async function FaqPage(props: PageProps) {
  const locale = await pageLocale(props);
  const faq = (await currentContent()).faq;
  if (!faq) notFound();
  const t = await getTranslations({ locale, namespace: "content.faq" });
  return (
    <>
      <PageHeader title={t("title")} intro={faq.intro && tr(faq.intro, locale)} locale={locale} />
      <Faq locale={locale} />
    </>
  );
}

async function Faq({ locale }: { locale: string }) {
  const access = await requireAccess(locale);
  const sections = visibleFaq(await currentContent(), access.celebrations);
  if (sections.length === 0) notFound();
  const t = await getTranslations({ locale, namespace: "content.faq" });

  return (
    <div className={containerClass("default", "flex max-w-3xl flex-col gap-12 py-12 sm:py-16")}>
      {sections.length > 1 ? (
        <nav aria-label={t("toc")}>
          <ul className="flex flex-wrap gap-2" data-testid="faq-toc">
            {sections.map((section) => (
              <li key={section.id}>
                <a href={`#${section.id}`} className="inline-flex min-h-11 items-center rounded-control border border-border bg-surface px-4 text-text hover:border-primary">
                  {tr(section.title, locale)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}

      {sections.map((section) => (
        <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} className="flex scroll-mt-24 flex-col gap-4" data-testid={`faq-${section.id}`}>
          <Heading id={`${section.id}-title`}>
            {tr(section.title, locale)}
          </Heading>
          <div className="flex flex-col gap-3">
            {section.items.map((item) => (
              <details key={item.id} id={`faq-${item.id}`} open={item.open} className="group scroll-mt-24 rounded-card border border-border bg-surface open:border-accent">
                <summary className="flex min-h-14 cursor-pointer list-none items-center gap-4 px-5 py-3 text-lg text-text [&::-webkit-details-marker]:hidden">
                  <span aria-hidden="true" className="w-7 shrink-0 font-display text-accent-ink tabular-nums">
                    {item.number}
                  </span>
                  <span className="flex-1 font-semibold">{tr(item.question, locale)}</span>
                  <span
                    aria-hidden="true"
                    className="size-2.5 shrink-0 rotate-45 border-r-2 border-b-2 border-accent-ink transition-transform group-open:-rotate-135 motion-reduce:transition-none"
                  />
                </summary>
                <div className="border-t border-border px-5 pt-4 pb-6 text-muted sm:pl-16">
                  <Blocks blocks={item.answer} locale={locale} />
                </div>
              </details>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
