import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cx } from "../cx";

/* Titles, small titles above them, running text and links, in the theme's fonts. Colours are
 * inherited, so they work on the page and on the primary colour alike. */

export type HeadingSize = "display" | "title" | "page" | "section" | "subsection" | "label";

const HEADINGS: Record<HeadingSize, string> = {
  /** The couple on the home page. */
  display: "font-display text-5xl leading-tight sm:text-7xl",
  /** Title of a guest page. */
  title: "font-display text-4xl leading-tight sm:text-5xl",
  /** Title of a back-office page. */
  page: "font-display text-4xl leading-tight",
  section: "font-display text-3xl sm:text-4xl",
  subsection: "font-display text-2xl",
  /** Title of a panel: small capitals. */
  label: "text-sm font-semibold tracking-[0.14em] uppercase",
};

const DEFAULT_SIZE: Record<1 | 2 | 3 | 4, HeadingSize> = { 1: "title", 2: "section", 3: "subsection", 4: "label" };

/** Class names of a heading size, for text that looks like a heading without being one. */
export const headingClass = (size: HeadingSize, className?: string) => cx(HEADINGS[size], className);

/** A heading of the outline (`level`) with the look of `size`: the two are chosen apart. */
export function Heading({ level = 2, size, className, ...props }: ComponentProps<"h2"> & { level?: 1 | 2 | 3 | 4; size?: HeadingSize }) {
  const Tag = `h${level}` as const;
  return <Tag {...props} className={cx(HEADINGS[size ?? DEFAULT_SIZE[level]], className)} />;
}

/** The small line above a title ("Programme", "You are invited"). */
export function Eyebrow({ tone = "accent", className, ...props }: ComponentProps<"p"> & { tone?: "accent" | "inherit" }) {
  return <p {...props} className={cx("text-xs font-semibold tracking-[0.25em] uppercase", tone === "accent" && "text-accent-ink", className)} />;
}

/** Running text: `muted` for what comes second, `lead` for an introduction. */
export function Text({ tone = "default", size = "base", className, ...props }: ComponentProps<"p"> & { tone?: "default" | "muted"; size?: "sm" | "base" | "lead" }) {
  return <p {...props} className={cx(tone === "muted" && "text-muted", size === "sm" && "text-sm", size === "lead" && "text-lg", className)} />;
}

/** A readable measure for long texts. */
export function Prose({ className, ...props }: ComponentProps<"div">) {
  return <div {...props} className={cx("max-w-[65ch]", className)} />;
}

export const textLinkClass = "font-medium underline decoration-accent decoration-2 underline-offset-4 hover:decoration-current";

/** A link inside text, underlined in the accent colour. */
export function TextLink({ className, ...props }: ComponentProps<typeof Link>) {
  return <Link {...props} className={cx(textLinkClass, className)} />;
}

/** "← Back to …" above a page title. */
export function BackLink({ children, className, ...props }: ComponentProps<typeof Link> & { children: ReactNode }) {
  return (
    <Link {...props} className={cx("mb-2 inline-flex min-h-11 items-center gap-1 underline underline-offset-4", className)}>
      <span aria-hidden="true">←</span>
      {children}
    </Link>
  );
}
