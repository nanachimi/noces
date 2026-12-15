import type { ComponentProps } from "react";
import { cx } from "../cx";

/* Messages and labels. A notice is announced to screen readers: "status" for information and
 * success, "alert" for a warning. */

export type NoticeTone = "info" | "success" | "warning";

const NOTICES: Record<NoticeTone, string> = {
  info: "border-border bg-surface",
  success: "border-2 border-accent bg-surface font-semibold",
  warning: "border-2 border-accent-ink bg-surface",
};

export function Notice({ tone = "info", className, ...props }: ComponentProps<"div"> & { tone?: NoticeTone }) {
  return <div role={tone === "warning" ? "alert" : "status"} {...props} className={cx("rounded-card border px-4 py-3 text-base text-text", NOTICES[tone], className)} />;
}

export type BadgeTone = "neutral" | "good" | "muted" | "accent";

const BADGES: Record<BadgeTone, string> = {
  neutral: "border-border bg-surface text-text",
  good: "border-accent bg-background text-text",
  muted: "border-border text-muted",
  accent: "border-primary bg-primary text-on-primary",
};

/** A short state next to a name ("Active", "Answered"). */
export function Badge({ tone = "neutral", className, ...props }: ComponentProps<"span"> & { tone?: BadgeTone }) {
  return <span {...props} className={cx("inline-flex items-center rounded-control border px-2.5 py-0.5 text-sm whitespace-nowrap", BADGES[tone], className)} />;
}
