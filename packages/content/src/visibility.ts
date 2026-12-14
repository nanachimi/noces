import type { Block, Content, FaqItem, FaqSection } from "./config";

/*
 * What a session may see of the content, decided on the server from the celebrations its access
 * level reveals. Pages, the menu and the private pictures route all go through these functions.
 */

/** Celebrations the session sees (`Access.celebrations`). */
export type Seen = readonly { id: string }[];

/** Visible when it names no celebration, or one the session sees. */
export function isVisible(item: { celebrations?: readonly string[] }, seen: Seen) {
  return !item.celebrations || item.celebrations.some((id) => seen.some((c) => c.id === id));
}

export type VisibleFaqSection = Omit<FaqSection, "items"> & { items: (FaqItem & { number: number })[] };

/** FAQ sections and questions of the session, questions numbered 1 to n in reading order. */
export function visibleFaq(content: Content, seen: Seen): VisibleFaqSection[] {
  let number = 0;
  return (content.faq?.sections ?? [])
    .filter((section) => isVisible(section, seen))
    .map((section) => ({ ...section, items: section.items.filter((item) => isVisible(item, seen)).map((item) => ({ ...item, number: ++number })) }))
    .filter((section) => section.items.length > 0);
}

export const visibleInfoSections = (content: Content, seen: Seen) => (content.info?.sections ?? []).filter((s) => isVisible(s, seen));
export const visibleContacts = (content: Content, seen: Seen) => content.contacts.filter((c) => isVisible(c, seen));
export const visiblePhotos = (content: Content, seen: Seen) => (content.gallery?.photos ?? []).filter((p) => isVisible(p, seen));

const blockFiles = (blocks: readonly Block[]) => blocks.flatMap((b) => (b.type === "photo" ? [b.file] : []));

/**
 * Private pictures shown to the session (`seen`), or every picture of the content (`seen` null).
 * The private route serves nothing else: a picture is never reachable by guessing its address.
 */
export function contentFiles(content: Content, seen: Seen | null): Set<string> {
  const shown = (item: { celebrations?: readonly string[] }) => seen === null || isVisible(item, seen);
  const files: string[] = [];
  if (content.home.cover) files.push(content.home.cover.file);
  for (const section of content.info?.sections ?? []) if (shown(section)) files.push(...blockFiles(section.blocks));
  for (const section of content.faq?.sections ?? []) {
    if (!shown(section)) continue;
    for (const item of section.items) if (shown(item)) files.push(...blockFiles(item.answer));
  }
  for (const photo of content.gallery?.photos ?? []) if (shown(photo)) files.push(photo.file);
  if (content.story) {
    if (content.story.cover) files.push(content.story.cover.file);
    files.push(...blockFiles(content.story.blocks));
  }
  return new Set(files);
}

/** Pages of the module that have something for the session, for the menu and the home page. */
export function visiblePages(content: Content, seen: Seen) {
  return {
    programme: Boolean(content.programme) && seen.length > 0,
    info: Boolean(content.info) && ((content.info?.venues && seen.length > 0) || visibleInfoSections(content, seen).length > 0 || visibleContacts(content, seen).length > 0),
    faq: visibleFaq(content, seen).length > 0,
    gallery: visiblePhotos(content, seen).length > 0,
    story: Boolean(content.story),
  };
}
export type ContentPage = keyof ReturnType<typeof visiblePages>;
