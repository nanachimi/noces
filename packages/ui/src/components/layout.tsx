import type { ComponentProps } from "react";
import { cx } from "../cx";

/* Page structure: a centred column, and sections with the theme's spacing (py-section). */

export type ContainerWidth = "prose" | "narrow" | "default" | "wide";

const WIDTHS: Record<ContainerWidth, string> = {
  prose: "max-w-[65ch]",
  narrow: "max-w-3xl",
  default: "max-w-5xl",
  wide: "max-w-6xl",
};

export function containerClass(width: ContainerWidth = "default", className?: string) {
  return cx("mx-auto w-full px-4", WIDTHS[width], className);
}

export function Container({ width, className, ...props }: ComponentProps<"div"> & { width?: ContainerWidth }) {
  return <div {...props} className={containerClass(width, className)} />;
}

export type SectionTone = "plain" | "surface" | "primary";

const TONES: Record<SectionTone, string> = {
  plain: "",
  surface: "border-y border-border bg-surface",
  primary: "bg-primary text-on-primary",
};

/** A band of the page: its background (`tone`), the theme's vertical spacing, a centred column inside. */
export function Section({ tone = "plain", width, className, inner, children, ...props }: ComponentProps<"section"> & { tone?: SectionTone; width?: ContainerWidth; inner?: string }) {
  return (
    <section {...props} className={cx("py-section", TONES[tone], className)}>
      <div className={containerClass(width, inner)}>{children}</div>
    </section>
  );
}
