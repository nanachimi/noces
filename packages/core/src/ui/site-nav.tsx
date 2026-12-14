"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { type PathTable, switchLocalePath } from "../i18n/paths";

export type SiteNavEntry = { href: string; label: string; emphasis?: boolean };
export type SiteLanguage = { code: string; name: string };

type Labels = { nav: string; menu: string; languages: string };

const linkClass =
  "inline-flex min-h-11 items-center px-3 text-base text-muted underline-offset-8 decoration-accent decoration-2 hover:text-text aria-[current=page]:text-text aria-[current=page]:underline";
/** The entry to act on (e.g. answer the invitation): a button. */
const emphasisClass =
  "ml-2 inline-flex min-h-11 items-center rounded-full bg-primary px-5 text-sm font-semibold tracking-[0.1em] text-on-primary uppercase transition-opacity hover:opacity-90 aria-[current=page]:underline aria-[current=page]:underline-offset-4";

function LanguageLinks({ locale, languages, table, label }: { locale: string; languages: SiteLanguage[]; table: PathTable; label: string }) {
  const pathname = usePathname();
  if (languages.length < 2) return null;
  return (
    <ul aria-label={label} className="flex gap-1">
      {languages.map((lang) => (
        <li key={lang.code}>
          <a
            href={switchLocalePath(table, locale, lang.code, pathname)}
            hrefLang={lang.code}
            lang={lang.code}
            title={lang.name}
            aria-current={lang.code === locale ? "true" : undefined}
            className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full px-2 text-sm tracking-[0.15em] text-text uppercase underline-offset-4 aria-[current=true]:underline"
          >
            {lang.code}
            <span className="sr-only"> ({lang.name})</span>
          </a>
        </li>
      ))}
    </ul>
  );
}

/**
 * Menu of the guest site: inline from 1024 px, behind a "Menu" button below (a disclosure, not a
 * dialog: its state is aria-expanded; Escape and every link close it, focus returns to the button). The entries come from the
 * server, already filtered for the session; this component only marks the current page.
 */
export function SiteNav({
  locale,
  entries,
  languages,
  table,
  labels,
  signOut,
}: {
  locale: string;
  entries: SiteNavEntry[];
  languages: SiteLanguage[];
  /** Translated addresses (plain data), for the language links. */
  table: PathTable;
  labels: Labels;
  /** The sign-out form, rendered on the server. */
  signOut: ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Marks the button once it responds (tests wait for it instead of clicking too early).
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  const button = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const current = (href: string) => (pathname === href ? "page" : undefined);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <>
      <div className="hidden items-center gap-4 lg:flex">
        <nav aria-label={labels.nav}>
          <ul className="flex items-center">
            {entries.map((entry) => (
              <li key={entry.href}>
                <Link href={entry.href} aria-current={current(entry.href)} className={entry.emphasis ? emphasisClass : linkClass}>
                  {entry.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <LanguageLinks locale={locale} languages={languages} table={table} label={labels.languages} />
        {signOut}
      </div>

      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        data-hydrated={hydrated ? "true" : undefined}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold text-text lg:hidden"
      >
        <span aria-hidden="true" className="flex w-4 flex-col gap-1">
          <span className="h-px bg-current" />
          <span className="h-px bg-current" />
          <span className="h-px bg-current" />
        </span>
        {labels.menu}
      </button>

      <div id={panelId} hidden={!open} className="absolute inset-x-0 top-full border-b border-border bg-background shadow-lg lg:hidden">
        <nav aria-label={labels.nav} className="mx-auto max-w-6xl px-4 py-4">
          <ul className="flex flex-col">
            {entries.map((entry) => (
              <li key={entry.href}>
                <Link
                  href={entry.href}
                  aria-current={current(entry.href)}
                  onClick={() => setOpen(false)}
                  className={
                    entry.emphasis
                      ? "mt-2 inline-flex min-h-12 items-center rounded-full bg-primary px-6 font-display text-2xl text-on-primary aria-[current=page]:underline aria-[current=page]:underline-offset-8"
                      : "flex min-h-12 items-center font-display text-2xl text-text aria-[current=page]:underline aria-[current=page]:decoration-accent aria-[current=page]:underline-offset-8"
                  }
                >
                  {entry.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 border-t border-border px-4 py-3">
          <LanguageLinks locale={locale} languages={languages} table={table} label={labels.languages} />
          {signOut}
        </div>
      </div>
    </>
  );
}
