import { containerClass } from "@noces/ui";
import type { ReactNode } from "react";
import type { Photo } from "../config";
import { PrivateImage } from "../images/private-image";
import { tr } from "../text";

/** Title of a content page, its introduction and, when the couple chose one, a cover photo. */
export function PageHeader({ title, intro, cover, locale, children }: { title: string; intro?: string; cover?: Photo; locale: string; children?: ReactNode }) {
  return (
    <header className="border-b border-border bg-surface">
      <div className={containerClass("default", "flex flex-col gap-4 py-12 sm:py-16")}>
        <h1 className="font-display text-4xl text-text sm:text-5xl">{title}</h1>
        {intro ? <p className="max-w-[65ch] text-lg text-muted">{intro}</p> : null}
        {children}
      </div>
      {cover ? (
        <div className={containerClass("default", "pb-10")}>
          <PrivateImage
            file={cover.file}
            alt={tr(cover.alt, locale)}
            position={cover.position}
            sizes="(min-width: 1024px) 992px, 100vw"
            priority
            imgClassName="aspect-[16/7] w-full rounded-card object-cover"
          />
        </div>
      ) : null}
    </header>
  );
}
