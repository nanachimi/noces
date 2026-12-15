"use client";

import { Button, Dialog } from "@noces/ui";
import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Picture } from "../images/picture";
import type { PrivateImageData } from "../images/types";

export type GalleryItem = { file: string; alt: string; position?: string; image: PrivateImageData };

/**
 * Photos in a grid; each opens a viewer (the modal `Dialog`: focus kept inside, Escape closes,
 * focus back on the photo). Arrow keys and buttons move between photos. The list comes from the
 * server, already filtered for the session.
 */
export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const t = useTranslations("content.gallery");
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const [index, setIndex] = useState<number | null>(null);
  const total = items.length;

  const open = (i: number) => setIndex(i);
  const move = useCallback((step: number) => setIndex((i) => (i === null ? i : (i + step + total) % total)), [total]);

  const shown = index !== null;
  useEffect(() => {
    if (!shown) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [move, shown]);

  const current = index === null ? null : items[index];

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" data-testid="gallery-grid">
        {items.map((item, i) => (
          <li key={item.file}>
            <button
              ref={(el) => {
                triggers.current[i] = el;
              }}
              type="button"
              onClick={() => open(i)}
              aria-label={t("open", { number: i + 1, total })}
              className="block w-full overflow-hidden rounded-card focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
            >
              <Picture
                image={item.image}
                alt={item.alt}
                position={item.position}
                sizes="(min-width: 1024px) 320px, (min-width: 640px) 31vw, 48vw"
                priority={i < 3}
                imgClassName="aspect-[4/5] w-full object-cover transition-transform duration-300 hover:scale-[1.03] motion-reduce:transition-none"
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog
        open={shown}
        tone="primary"
        size="full"
        label={index === null ? undefined : t("dialog", { number: index + 1, total })}
        onClose={() => {
          if (index !== null) triggers.current[index]?.focus();
          setIndex(null);
        }}
      >
        {current && index !== null ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 p-3">
              <p aria-live="polite" className="px-2 text-sm tabular-nums">
                {t("dialog", { number: index + 1, total })}
              </p>
              <form method="dialog">
                <Button type="submit" variant="framed" size="sm" autoFocus>
                  {t("close")}
                </Button>
              </form>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center px-3">
              <Picture key={current.file} image={current.image} alt={current.alt} sizes="100vw" priority imgClassName="max-h-[calc(100dvh-9rem)] w-auto max-w-full object-contain" />
            </div>
            {total > 1 ? (
              <div className="flex justify-center gap-3 p-3">
                <Button type="button" variant="framed" size="sm" onClick={() => move(-1)}>
                  {t("previous")}
                </Button>
                <Button type="button" variant="framed" size="sm" onClick={() => move(1)}>
                  {t("next")}
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </Dialog>
    </>
  );
}
