import { cardClass, containerClass, Eyebrow, Heading, headingClass } from "@noces/ui";
import { formatLongDate } from "@noces/core/format";
import { requireAccess } from "@noces/core/server";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { shownVenue } from "../celebration";
import type { Contact } from "../config";
import { currentContent } from "../content";
import { tr } from "../text";
import { Blocks } from "../ui/blocks";
import { MapLinks } from "../ui/map-links";
import { PageHeader } from "../ui/page-header";
import { visibleContacts, visibleInfoSections } from "../visibility";
import { type PageProps, pageLocale, pageMetadata } from "./common";

export const generateMetadata = pageMetadata("content.info");

/**
 * Practical information: getting to each celebration the session sees, the couple's sections
 * (parking, where to stay…) and the contacts, each only when it has something for this session;
 * the table of contents follows.
 */
export default async function InfoPage(props: PageProps) {
  const locale = await pageLocale(props);
  const info = (await currentContent()).info;
  if (!info) notFound();
  const t = await getTranslations({ locale, namespace: "content.info" });
  return (
    <>
      <PageHeader title={t("title")} intro={info.intro && tr(info.intro, locale)} locale={locale} />
      <Info locale={locale} />
    </>
  );
}

const whatsappUrl = (phone: string) => `https://wa.me/${phone.replace(/\D/g, "")}`;

async function Info({ locale }: { locale: string }) {
  const access = await requireAccess(locale);
  const content = await currentContent();
  const t = await getTranslations({ locale, namespace: "content.info" });
  const showVenues = Boolean(content.info?.venues) && access.celebrations.length > 0;
  const sections = visibleInfoSections(content, access.celebrations);
  const contacts = visibleContacts(content, access.celebrations);
  const toc = [
    ...(showVenues ? [{ id: "venues", title: t("venues") }] : []),
    ...sections.map((s) => ({ id: s.id, title: tr(s.title, locale) })),
    ...(contacts.length > 0 ? [{ id: "contacts", title: t("contacts") }] : []),
  ];

  return (
    <div className={containerClass("default", "grid gap-10 py-12 sm:py-16 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-16")}>
      {toc.length > 1 ? (
        <nav aria-label={t("toc")} data-testid="info-toc" className="lg:sticky lg:top-24 lg:self-start">
          <ol className="flex flex-wrap gap-2 lg:flex-col lg:gap-0 lg:border-l lg:border-border">
            {toc.map((entry, i) => (
              <li key={entry.id}>
                <a
                  href={`#${entry.id}`}
                  className="inline-flex min-h-11 items-center gap-2 rounded-control border border-border px-4 text-sm text-text hover:border-primary lg:rounded-none lg:border-0 lg:border-l-2 lg:border-transparent lg:hover:border-accent"
                >
                  <span className="font-display text-accent-ink tabular-nums">{String(i + 1).padStart(2, "0")}</span>
                  {entry.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      ) : (
        <div className="hidden lg:block" />
      )}

      <div className="flex min-w-0 flex-col gap-14">
        {showVenues ? (
          <section id="venues" aria-labelledby="venues-title" className="flex scroll-mt-24 flex-col gap-6">
            <Heading id="venues-title">
              {t("venues")}
            </Heading>
            <ul className="flex flex-col divide-y divide-border border-y border-border">
              {access.celebrations.map((c) => {
                const entry = content.programme?.celebrations[c.id];
                const venue = shownVenue(c, entry);
                return (
                  <li key={c.id} data-testid={`venue-${c.id}`} className="flex flex-col gap-2 py-6">
                    <Eyebrow className="first-letter:uppercase">{formatLongDate(c.date, locale)}</Eyebrow>
                    <Heading level={3}>{tr(c.title, locale)}</Heading>
                    {venue.confirmed ? (
                      <>
                        {venue.name ? <p className="font-semibold text-text">{venue.name}</p> : null}
                        <address className="text-muted not-italic">
                          {venue.address}, {venue.city}, {venue.country}
                        </address>
                        <MapLinks query={venue.mapQuery} place={venue.name ?? venue.address} locale={locale} />
                      </>
                    ) : (
                      <p className="text-muted">
                        {venue.city}, {venue.country}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ) : null}

        {sections.map((section) => (
            <section key={section.id} id={section.id} aria-labelledby={`${section.id}-title`} data-testid={`info-${section.id}`} className="flex scroll-mt-24 flex-col gap-4">
              <Heading id={`${section.id}-title`}>
                {tr(section.title, locale)}
              </Heading>
              <div className="text-lg text-muted">
                <Blocks blocks={section.blocks} locale={locale} />
              </div>
            </section>
        ))}

        {contacts.length > 0 ? (
          <section id="contacts" aria-labelledby="contacts-title" data-testid="info-contacts" className="flex scroll-mt-24 flex-col gap-6">
            <Heading id="contacts-title">
              {t("contacts")}
            </Heading>
            <ul className="grid gap-4 sm:grid-cols-2">
              {contacts.map((contact) => (
                <ContactCard key={contact.name} contact={contact} locale={locale} />
              ))}
            </ul>
          </section>
        ) : null}
      </div>
    </div>
  );
}

async function ContactCard({ contact, locale }: { contact: Contact; locale: string }) {
  const t = await getTranslations({ locale, namespace: "content" });
  const linkClass = "inline-flex min-h-11 items-center rounded-control border border-border px-4 text-sm font-semibold text-text hover:border-primary";
  return (
    <li className={cardClass({ padding: "none" }, "flex flex-col gap-3 p-6")}>
      <div>
        <p className={headingClass("subsection")}>{contact.name}</p>
        {contact.role ? <p className="text-muted">{tr(contact.role, locale)}</p> : null}
      </div>
      {contact.phone ? <p className="text-text tabular-nums">{contact.phone}</p> : null}
      <div className="flex flex-wrap gap-2">
        {contact.phone ? (
          <a href={`tel:${contact.phone}`} aria-label={t("info.callLabel", { name: contact.name })} className={linkClass}>
            {t("info.call")}
          </a>
        ) : null}
        {contact.phone && contact.whatsapp ? (
          <a
            href={whatsappUrl(contact.phone)}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`${t("info.whatsappLabel", { name: contact.name })} ${t("blocks.newTab")}`}
            className={linkClass}
          >
            {t("info.whatsapp")}
          </a>
        ) : null}
        {contact.email ? (
          <a href={`mailto:${contact.email}`} aria-label={t("info.emailLabel", { name: contact.name })} className={linkClass}>
            {t("info.email")}
          </a>
        ) : null}
      </div>
    </li>
  );
}
