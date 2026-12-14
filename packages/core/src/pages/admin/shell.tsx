import { modules } from "@noces/wedding";
import Link from "next/link";
import { type ReactNode, Suspense } from "react";
import { firstName, initials } from "../../admin/profile";
import { getAdminI18n } from "../../admin/server";
import { buildDictionary, CORE_SECTIONS } from "../../admin/i18n";
import { AdminI18nProvider } from "../../admin/ui/i18n-provider";
import { AdminNav } from "../../admin/ui/nav";
import { ProfileMenu } from "../../admin/ui/profile-menu";
import type { AdminNavItem } from "../../modules";
import { signOutAdmin } from "./actions";

const NAV: AdminNavItem[] = [
  { href: "/admin", label: "nav.dashboard" },
  ...modules.flatMap((m) => m.admin?.nav ?? []),
  { href: "/admin/codes", label: "nav.codes" },
  { href: "/admin/journal", label: "nav.journal" },
];
const DICTIONARY = buildDictionary([...CORE_SECTIONS, ...modules.flatMap((m) => m.admin?.sections ?? [])]);

/**
 * Signed-in back-office: header (account menu), navigation, content. Rendered per request
 * (session): everything is inside the Suspense boundary.
 */
export default function AdminShellLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh" />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}

async function AdminShell({ children }: { children: ReactNode }) {
  const { admin, t } = await getAdminI18n();
  return (
    <AdminI18nProvider messages={DICTIONARY[admin.locale]}>
      <div className="flex min-h-dvh flex-col" lang={admin.locale}>
        <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4">
            <Link href="/admin" className="inline-flex min-h-11 items-center text-xs font-semibold tracking-[0.2em] uppercase">
              {t("header.brand")}
            </Link>
            <ProfileMenu name={admin.name} firstName={firstName(admin.name)} email={admin.email} initials={initials(admin.name)} signOut={signOutAdmin} />
          </div>
        </header>
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-6 lg:flex-row lg:gap-10">
          <aside className="lg:w-56 lg:shrink-0">
            <AdminNav items={NAV} />
          </aside>
          <main className="min-w-0 flex-1 pb-16">{children}</main>
        </div>
      </div>
    </AdminI18nProvider>
  );
}
