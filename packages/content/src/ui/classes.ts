/** Classes shared by the content pages (tokens of @noces/core/theme.css only). */
export const ui = {
  container: "mx-auto w-full max-w-5xl px-4",
  prose: "max-w-[65ch]",
  eyebrow: "text-xs font-semibold tracking-[0.25em] text-accent-ink uppercase",
  h2: "font-display text-3xl text-text sm:text-4xl",
  h3: "font-display text-2xl text-text",
  card: "rounded-2xl border border-border bg-surface",
  primaryButton:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-on-primary transition-opacity hover:opacity-90 motion-reduce:transition-none",
  outlineButton:
    "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary px-5 text-sm font-semibold text-text transition-colors hover:bg-primary hover:text-on-primary motion-reduce:transition-none",
  link: "font-medium text-text underline decoration-accent decoration-2 underline-offset-4 hover:decoration-text",
} as const;
