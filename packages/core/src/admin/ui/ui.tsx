import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { secondaryButtonClass } from "./classes";

/* Shared pieces of the back-office (server, no JavaScript), on the theme tokens only. */

const cx = (...classes: (string | false | null | undefined)[]) => classes.filter(Boolean).join(" ");

export const field =
  "min-h-12 w-full rounded-lg border border-text/25 bg-surface px-4 py-2 text-lg text-text focus-visible:outline-2 focus-visible:outline-accent-ink aria-[invalid=true]:border-accent-ink";
export const primaryButton =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-6 text-xs font-semibold tracking-[0.2em] uppercase text-on-primary transition-opacity hover:opacity-90 disabled:opacity-60";
export const secondaryButton = secondaryButtonClass;

export function PageTitle({ title, intro, action }: { title: string; intro?: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="font-display text-4xl leading-tight">{title}</h1>
        {intro ? <div className="mt-1 max-w-2xl text-muted">{intro}</div> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}

export function Panel({ title, children, className }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={cx("rounded-2xl border border-border bg-surface p-5 sm:p-6", className)}>
      {title ? <h2 className="mb-4 text-sm font-semibold tracking-[0.14em] uppercase">{title}</h2> : null}
      {children}
    </section>
  );
}

export function Notice({ children, tone = "info" }: { children: ReactNode; tone?: "info" | "warn" }) {
  return (
    <p role={tone === "warn" ? "alert" : "status"} className={cx("mb-6 rounded-lg border px-4 py-3 text-base", tone === "warn" ? "border-accent-ink/60 bg-background" : "border-accent bg-background")}>
      {children}
    </p>
  );
}

export function Badge({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "good" | "muted" }) {
  return (
    <span className={cx("inline-flex items-center rounded-full border px-2.5 py-0.5 text-sm whitespace-nowrap", tone === "good" ? "border-accent bg-background" : tone === "muted" ? "border-border text-muted" : "border-border")}>
      {children}
    </span>
  );
}

export function ButtonLink({ variant = "primary", className, ...props }: ComponentProps<typeof Link> & { variant?: "primary" | "secondary" }) {
  return <Link {...props} className={cx(variant === "primary" ? primaryButton : secondaryButton, className)} />;
}

export function Stat({ label, value, hint, href }: { label: string; value: ReactNode; hint?: string; href?: string }) {
  const body = (
    <>
      <span className="text-sm tracking-[0.14em] uppercase text-muted">{label}</span>
      <span className="font-display text-4xl">{value}</span>
      {hint ? <span className="text-sm text-muted">{hint}</span> : null}
    </>
  );
  const className = "flex flex-col gap-1 rounded-2xl border border-border bg-surface p-5";
  return href ? (
    <Link href={href} className={cx(className, "hover:border-text")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}
