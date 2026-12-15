import Link from "next/link";
import type { ComponentProps } from "react";
import { cx } from "../cx";

/*
 * Buttons and links that look like buttons. One look per role:
 * - primary: the one thing to do on the page;
 * - secondary: other actions, quieter;
 * - outline: an action on the page's own background, framed by the primary colour;
 * - ghost: a text action (cancel, back);
 * - framed: on the primary colour (access screen, personal link), framed by the accent.
 * Every size keeps a 44 px target; corners follow the theme's shape (rounded-control).
 */

export type ButtonVariant = "primary" | "secondary" | "outline" | "ghost" | "framed";
export type ButtonSize = "sm" | "md" | "lg";
export type ButtonStyle = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Small capitals with letter spacing (labels of the back-office). */
  caps?: boolean;
  /** The whole width of its container. */
  block?: boolean;
};

const BASE =
  "inline-flex items-center justify-center gap-2 text-center font-semibold transition-colors motion-reduce:transition-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60";

const VARIANTS: Record<ButtonVariant, string> = {
  primary: "rounded-control bg-primary text-on-primary hover:bg-primary/90",
  secondary: "rounded-control border border-muted bg-surface text-text hover:border-text",
  outline: "rounded-control border border-primary text-text hover:bg-primary hover:text-on-primary",
  ghost: "rounded-control text-text underline-offset-4 hover:underline",
  framed:
    "rounded-control border border-accent tracking-[0.2em] text-on-primary uppercase hover:bg-accent hover:text-primary focus-visible:bg-accent focus-visible:text-primary focus-visible:outline-accent",
};

const SIZES: Record<ButtonSize, string> = {
  sm: "min-h-11 px-4 text-sm",
  md: "min-h-12 px-6 text-sm",
  lg: "min-h-12 px-8 text-base",
};

/** Class names of a button, for elements that are not <button> or <Link> (a <summary>, a label). */
export function buttonClass({ variant = "primary", size = "md", caps = false, block = false }: ButtonStyle = {}, className?: string) {
  return cx(BASE, VARIANTS[variant], SIZES[size], caps && "text-xs tracking-[0.2em] uppercase", block && "w-full", className);
}

export function Button({ variant, size, caps, block, className, ...props }: ComponentProps<"button"> & ButtonStyle) {
  return <button {...props} className={buttonClass({ variant, size, caps, block }, className)} />;
}

/** A link to a page, with the look of a button. */
export function ButtonLink({ variant, size, caps, block, className, ...props }: ComponentProps<typeof Link> & ButtonStyle) {
  return <Link {...props} className={buttonClass({ variant, size, caps, block }, className)} />;
}
