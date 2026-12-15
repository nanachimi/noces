import { defineModule, type SiteNavItem } from "@noces/core/modules";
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

const PAGES = Object.keys(CONTENT_PAGES) as ContentPage[];

/**
 * The content module, for `export const modules` in noces.config.ts. A wedding enables it with its
 * content as settings (`{ name: "content", settings: { programme: {…}, faq: {…} } }`), validated
 * against the wedding. Only the pages the couple writes exist for that wedding (404 otherwise);
 * a menu entry is hidden from a session with nothing to see there.
 */
export const contentModule = defineModule<Content>({
  name: "content",
  messages: contentMessages,
  settings: (wedding, input) => defineContent(wedding, input as ContentInput),
  pathnames: Object.fromEntries(PAGES.map((page) => [CONTENT_PAGES[page].path, CONTENT_PAGES[page].pathnames])),
  site: {
    nav: PAGES.map(
      (page): SiteNavItem<Content> => ({
        href: CONTENT_PAGES[page].path,
        label: `content.nav.${page}`,
        visible: ({ celebrations }, { settings }) => visiblePages(settings, celebrations)[page],
      }),
    ),
  },
});
