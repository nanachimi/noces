import type { Wedding } from "@noces/core/config";
import type { NocesModule, SiteNavItem } from "@noces/core/modules";
import { type Content, type ContentInput, defineContent } from "./config";
import { contentMessages } from "./i18n/messages";
import { type ContentPage, visiblePages } from "./visibility";

/** Internal path and address of each page of the module, in every language Noces ships. */
export const CONTENT_PAGES = {
  programme: { path: "/programme", pathnames: { fr: "/programme", de: "/programm", en: "/programme" } },
  info: { path: "/info", pathnames: { fr: "/infos-pratiques", de: "/praktische-infos", en: "/practical-info" } },
  faq: { path: "/faq", pathnames: { fr: "/faq", de: "/faq", en: "/faq" } },
  gallery: { path: "/gallery", pathnames: { fr: "/galerie", de: "/galerie", en: "/gallery" } },
  story: { path: "/story", pathnames: { fr: "/notre-histoire", de: "/unsere-geschichte", en: "/our-story" } },
} as const satisfies Record<ContentPage, unknown>;

export type ContentModule = NocesModule & { name: "content"; content: Content };

/**
 * The content module of a wedding, for `export const modules` in wedding.config.ts:
 * `contentModule(wedding, { programme: {…}, faq: {…} })`. Only the pages the couple writes exist:
 * their addresses and menu entries; a menu entry is hidden from a session with nothing to see there.
 */
export function contentModule(wedding: Wedding, input: ContentInput): ContentModule {
  const content = defineContent(wedding, input);
  const pages = (Object.keys(CONTENT_PAGES) as ContentPage[]).filter((page) => content[page] !== undefined);
  return {
    name: "content",
    content,
    messages: contentMessages,
    pathnames: Object.fromEntries(pages.map((page) => [CONTENT_PAGES[page].path, CONTENT_PAGES[page].pathnames])),
    site: {
      nav: pages.map(
        (page): SiteNavItem => ({
          href: CONTENT_PAGES[page].path,
          label: `content.nav.${page}`,
          visible: ({ celebrations }) => visiblePages(content, celebrations)[page],
        }),
      ),
    },
  };
}
