import { containerClass } from "@noces/ui";
import { requireAccess } from "@noces/core/server";
import { notFound } from "next/navigation";
import { currentContent } from "../content";
import { tr } from "../text";
import { Blocks } from "../ui/blocks";
import { PageHeader } from "../ui/page-header";
import { type PageProps, pageLocale, pageMetadata } from "./common";

export const generateMetadata = pageMetadata("content.nav", async (locale) => {
  const story = (await currentContent()).story;
  return story ? tr(story.title, locale) : undefined;
});

/** The couple's story: title, lead, cover photo and the text in reading order. */
export default async function StoryPage(props: PageProps) {
  const locale = await pageLocale(props);
  const story = (await currentContent()).story;
  if (!story) notFound();
  return (
    <>
      <PageHeader title={tr(story.title, locale)} intro={story.lead && tr(story.lead, locale)} cover={story.cover} locale={locale} />
      <Story locale={locale} />
    </>
  );
}

async function Story({ locale }: { locale: string }) {
  // Behind the code like every page (proxy.ts), checked again here.
  await requireAccess(locale);
  const story = (await currentContent()).story!;
  return (
    <article className={containerClass("default", "max-w-3xl py-12 text-lg text-text sm:py-16")} data-testid="story">
      <Blocks blocks={story.blocks} locale={locale} />
    </article>
  );
}
