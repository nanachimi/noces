"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";
import { useAdminT } from "./i18n-provider";

/**
 * Account menu: a round button with the initials; on click, first name and e-mail, "Profile" and
 * "Sign out". Closes on an outside click, on Escape (focus back to the button) and on choice.
 */
export function ProfileMenu({ name, firstName, email, initials, signOut }: { name: string; firstName: string; email: string; initials: string; signOut: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const t = useAdminT();
  const menuId = useId();
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative">
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("menu.account", { name })}
        className="flex size-11 items-center justify-center rounded-full bg-primary text-sm font-semibold tracking-wider text-on-primary outline-offset-2"
        data-testid="profile-button"
      >
        <span aria-hidden="true">{initials}</span>
      </button>
      {open ? (
        <div id={menuId} className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-2xl border border-border bg-surface shadow-xl" data-testid="profile-menu">
          <div className="border-b border-border px-4 py-3">
            <p className="text-lg font-semibold" data-testid="admin-name">
              {firstName}
            </p>
            <p className="truncate text-sm text-muted">{email}</p>
          </div>
          <Link href="/admin/profile" onClick={() => setOpen(false)} className="flex min-h-11 items-center px-4 hover:bg-background">
            {t("menu.profile")}
          </Link>
          <form action={signOut} className="border-t border-border">
            <button type="submit" className="flex min-h-11 w-full items-center px-4 text-left hover:bg-background">
              {t("menu.logout")}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
