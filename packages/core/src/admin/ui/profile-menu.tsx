"use client";

import { cardClass } from "@noces/ui";
import { useDisclosure } from "@noces/ui/client";
import Link from "next/link";
import { useAdminT } from "./i18n-provider";

/**
 * Account menu: a round button with the initials; on click, first name and e-mail, "Profile" and
 * "Sign out". Closes on an outside click, on Escape (focus back to the button) and on choice.
 */
export function ProfileMenu({ name, firstName, email, initials, signOut }: { name: string; firstName: string; email: string; initials: string; signOut: () => Promise<void> }) {
  const t = useAdminT();
  const menu = useDisclosure({ closeOnOutside: true });
  const item = "flex min-h-11 w-full items-center px-4 text-left hover:bg-background focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-ink";

  return (
    <div ref={menu.rootRef} className="relative">
      <button
        {...menu.buttonProps}
        className="flex size-11 items-center justify-center rounded-control bg-primary text-sm font-semibold tracking-wider text-on-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
        data-testid="profile-button"
      >
        {/* The initials are shown; the account is read (no aria-label: its name would not contain what is seen). */}
        <span aria-hidden="true">{initials}</span>
        <span className="sr-only">{t("menu.account", { name })}</span>
      </button>
      {menu.open ? (
        <div id={menu.panelProps.id} className={cardClass({ padding: "none" }, "absolute right-0 z-40 mt-2 w-64 overflow-hidden shadow-xl")} data-testid="profile-menu">
          <div className="border-b border-border px-4 py-3">
            <p className="text-lg font-semibold" data-testid="admin-name">
              {firstName}
            </p>
            <p className="truncate text-sm text-muted">{email}</p>
          </div>
          <Link href="/admin/profile" onClick={menu.close} className={item}>
            {t("menu.profile")}
          </Link>
          <form action={signOut} className="border-t border-border">
            <button type="submit" className={item}>
              {t("menu.logout")}
            </button>
          </form>
        </div>
      ) : null}
    </div>
  );
}
