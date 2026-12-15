import Link from "next/link";
import type { ComponentProps, HTMLAttributes, ReactNode } from "react";
import { cx } from "../cx";
import { Heading } from "./text";

/*
 * Cards: a surface with the theme's corners (rounded-card).
 * - surface: a panel on the page;
 * - dashed: an empty state;
 * - framed: on the primary colour, a frame in the accent with a second, lighter line around it
 *   (access screen, personal link).
 */

export type CardTone = "surface" | "dashed" | "framed";

const TONES: Record<CardTone, string> = {
  surface: "rounded-card border border-border bg-surface",
  dashed: "rounded-card border border-dashed border-border text-center text-muted",
  framed: "rounded-card border border-accent text-on-primary outline outline-offset-8 outline-accent/35",
};

const PADDINGS = { none: "", md: "p-5 sm:p-6", lg: "px-8 py-12" } as const;

export function cardClass({ tone = "surface", padding = "md" }: { tone?: CardTone; padding?: keyof typeof PADDINGS } = {}, className?: string) {
  return cx(TONES[tone], PADDINGS[padding], className);
}

type CardProps = Omit<HTMLAttributes<HTMLElement>, "title"> & {
  tone?: CardTone;
  padding?: keyof typeof PADDINGS;
  /** A small-capitals title at the top (a heading of level 2). */
  title?: ReactNode;
  as?: "div" | "section" | "article" | "li";
};

export function Card({ tone, padding, title, as: Tag = title ? "section" : "div", className, children, ...props }: CardProps) {
  return (
    <Tag {...props} className={cardClass({ tone, padding }, className)}>
      {title ? (
        <Heading level={2} size="label" className="mb-4">
          {title}
        </Heading>
      ) : null}
      {children}
    </Tag>
  );
}

/** Nothing to show yet: a dashed card with a sentence. */
export function EmptyState({ className, children, ...props }: ComponentProps<"p">) {
  return (
    <p {...props} className={cardClass({ tone: "dashed", padding: "none" }, cx("p-8", className))}>
      {children}
    </p>
  );
}

/** A figure with its label and a hint; a link to its page when `href` is given. */
export function Stat({ label, value, hint, href, className }: { label: string; value: ReactNode; hint?: string; href?: string; className?: string }) {
  const body = (
    <>
      <span className="text-sm tracking-[0.14em] text-muted uppercase">{label}</span>
      <span className="font-display text-4xl">{value}</span>
      {hint ? <span className="text-sm text-muted">{hint}</span> : null}
    </>
  );
  const classes = cardClass({ padding: "none" }, cx("flex flex-col gap-1 p-5", className));
  return href ? (
    <Link href={href} className={cx(classes, "hover:border-text")}>
      {body}
    </Link>
  ) : (
    <div className={classes}>{body}</div>
  );
}
