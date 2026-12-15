import { cardClass, cx, textLinkClass } from "@noces/ui";
import { localePath } from "@noces/core/i18n";
import { getTranslations } from "next-intl/server";
import type { Block } from "../config";
import { PrivateImage } from "../images/private-image";
import { tr } from "../text";
import { MapLinks } from "./map-links";

/** "/info#parking" → "/de/praktische-infos#parking"; an https address stays as it is. */
const resolveHref = (href: string, locale: string) => (href.startsWith("/") ? localePath(locale, href) : href);

const Lead = ({ text }: { text?: string }) => (text ? <strong className="font-semibold text-text">{text} </strong> : null);

/** Texts written by the couple: paragraphs, lists, quotes, places, photos, links. */
export async function Blocks({ blocks, locale }: { blocks: readonly Block[]; locale: string }) {
  const t = await getTranslations({ locale, namespace: "content.blocks" });
  return (
    <div className="flex flex-col gap-4">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "paragraph":
            return (
              <p key={i} className="max-w-[65ch]">
                <Lead text={block.lead && tr(block.lead, locale)} />
                {tr(block.text, locale)}
              </p>
            );
          case "list":
            return (
              <ul key={i} className="max-w-[65ch] flex list-disc flex-col gap-2 pl-5 marker:text-accent-ink">
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Lead text={item.lead && tr(item.lead, locale)} />
                    {tr(item.text, locale)}
                  </li>
                ))}
              </ul>
            );
          case "quote":
            return (
              <figure key={i} className="max-w-[65ch] border-l-2 border-accent pl-5">
                <blockquote className="font-display text-xl text-text italic">{tr(block.text, locale)}</blockquote>
                {block.by ? <figcaption className="mt-2 text-sm text-muted">{tr(block.by, locale)}</figcaption> : null}
              </figure>
            );
          case "place":
            return (
              <div key={i} className={cardClass({ padding: "none" }, "flex flex-col gap-2 p-5")} data-testid="block-place">
                <p className="font-semibold text-text">{block.name}</p>
                {block.address ? <address className="text-muted not-italic">{block.address}</address> : null}
                {block.note ? <p className="text-muted">{tr(block.note, locale)}</p> : null}
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  {block.url ? (
                    <a href={block.url} target="_blank" rel="noopener noreferrer" className={cx(textLinkClass, "inline-flex min-h-11 items-center")}>
                      {t("website")}
                      <span className="sr-only"> {block.name} {t("newTab")}</span>
                    </a>
                  ) : null}
                  {block.phone ? (
                    <a href={`tel:${block.phone}`} className={cx(textLinkClass, "inline-flex min-h-11 items-center")}>
                      {t("call")} <span className="ml-1 tabular-nums">{block.phone}</span>
                    </a>
                  ) : null}
                </div>
                {block.address || block.mapQuery ? <MapLinks query={block.mapQuery ?? `${block.name}, ${block.address}`} place={block.name} locale={locale} /> : null}
              </div>
            );
          case "photo":
            return (
              <figure key={i} className="flex flex-col gap-2">
                <PrivateImage
                  file={block.file}
                  alt={tr(block.alt, locale)}
                  position={block.position}
                  sizes="(min-width: 1024px) 768px, 92vw"
                  imgClassName="h-auto w-full rounded-card"
                />
                {block.caption ? <figcaption className="text-sm text-muted italic">{tr(block.caption, locale)}</figcaption> : null}
              </figure>
            );
          case "link": {
            const external = !block.href.startsWith("/");
            return (
              <p key={i}>
                <a
                  href={resolveHref(block.href, locale)}
                  className={cx(textLinkClass, "inline-flex min-h-11 items-center")}
                  {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  {tr(block.label, locale)}
                  {external ? <span className="sr-only"> {t("newTab")}</span> : null}
                </a>
              </p>
            );
          }
          case "divider":
            return <hr key={i} className="my-4 w-24 border-accent" />;
        }
      })}
    </div>
  );
}
