import { containerClass } from "@noces/ui";
import { requireAccess } from "@noces/core/server";
import { notFound } from "next/navigation";
import { NextIntlClientProvider } from "next-intl";
import { getMessages, getTranslations } from "next-intl/server";
import { currentContent } from "../content";
import { privateImage } from "../images/manifest";
import { currentSite } from "@noces/core/server";
import { tr } from "../text";
import { GalleryGrid } from "../ui/gallery-grid";
import { PageHeader } from "../ui/page-header";
import { visiblePhotos } from "../visibility";
import { type PageProps, pageLocale, pageMetadata } from "./common";

export const generateMetadata = pageMetadata("content.gallery");

/** Gallery: the photos the session may see (filtered on the server), in the couple's order. */
export default async function GalleryPage(props: PageProps) {
  const locale = await pageLocale(props);
  const gallery = (await currentContent()).gallery;
  if (!gallery) notFound();
  const t = await getTranslations({ locale, namespace: "content.gallery" });
  return (
    <>
      <PageHeader title={t("title")} intro={gallery.intro && tr(gallery.intro, locale)} locale={locale} />
      <Gallery locale={locale} />
    </>
  );
}

async function Gallery({ locale }: { locale: string }) {
  const access = await requireAccess(locale);
  const content = await currentContent();
  const site = await currentSite();
  const photos = visiblePhotos(content, access.celebrations);
  if (photos.length === 0) notFound();
  const t = await getTranslations({ locale, namespace: "content.gallery" });
  const messages = (await getMessages()) as { content: { gallery: unknown } };
  const items = photos.map((photo) => ({ file: photo.file, alt: tr(photo.alt, locale), position: photo.position, image: privateImage(site.id, photo.file) }));

  return (
    <div className={containerClass("default", "flex flex-col gap-8 py-12 sm:py-16")}>
      <NextIntlClientProvider messages={{ content: { gallery: messages.content.gallery } }}>
        <GalleryGrid items={items} />
      </NextIntlClientProvider>
      {content.gallery?.credit ? (
        <p className="text-center text-sm text-muted" data-testid="gallery-credit">
          {t("credit", { credit: content.gallery.credit })}
        </p>
      ) : null}
    </div>
  );
}
