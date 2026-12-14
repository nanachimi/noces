"use client";

import { useTranslations } from "next-intl";
import { useCallback, useEffect, useRef, useState } from "react";
import { Picture } from "../images/picture";
import type { PrivateImageData } from "../images/types";

export type GalleryItem = { file: string; alt: string; position?: string; image: PrivateImageData };

/**
 * Photos in a grid; each opens a viewer (native modal <dialog>: focus kept inside, Escape closes,
 * focus back on the photo). Arrow keys and buttons move between photos. The list comes from the
 * server, already filtered for the session.
 */
export function GalleryGrid({ items }: { items: GalleryItem[] }) {
  const t = useTranslations("content.gallery");
  const dialog = useRef<HTMLDialogElement>(null);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const [index, setIndex] = useState<number | null>(null);
  const total = items.length;

  const open = (i: number) => {
    setIndex(i);
    dialog.current?.showModal();
  };
  const move = useCallback((step: number) => setIndex((i) => (i === null ? i : (i + step + total) % total)), [total]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") move(1);
      if (event.key === "ArrowLeft") move(-1);
    };
    element.addEventListener("keydown", onKey);
    return () => element.removeEventListener("keydown", onKey);
  }, [move]);

  const current = index === null ? null : items[index];
  const button = "inline-flex min-h-11 min-w-11 items-center justify-center rounded-full border border-on-primary/40 px-4 text-sm font-semibold text-on-primary hover:bg-on-primary/10";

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
              className="block w-full overflow-hidden rounded-xl"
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

      <dialog
        ref={dialog}
        aria-label={index === null ? undefined : t("dialog", { number: index + 1, total })}
        onClose={() => {
          if (index !== null) triggers.current[index]?.focus();
          setIndex(null);
        }}
        className="m-auto h-dvh max-h-none w-screen max-w-none bg-primary p-0 text-on-primary backdrop:bg-primary"
      >
        {current && index !== null ? (
          <div className="flex h-full flex-col">
            <div className="flex items-center justify-between gap-4 p-3">
              <p aria-live="polite" className="px-2 text-sm tabular-nums">
                {t("dialog", { number: index + 1, total })}
              </p>
              <form method="dialog">
                <button type="submit" className={button} autoFocus>
                  {t("close")}
                </button>
              </form>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center px-3">
              <Picture key={current.file} image={current.image} alt={current.alt} sizes="100vw" priority imgClassName="max-h-[calc(100dvh-9rem)] w-auto max-w-full object-contain" />
            </div>
            {total > 1 ? (
              <div className="flex justify-center gap-3 p-3">
                <button type="button" onClick={() => move(-1)} className={button}>
                  {t("previous")}
                </button>
                <button type="button" onClick={() => move(1)} className={button}>
                  {t("next")}
                </button>
              </div>
            ) : null}
          </div>
        ) : null}
      </dialog>
    </>
  );
}
