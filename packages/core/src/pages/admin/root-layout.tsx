import { wedding } from "@noces/wedding";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { monogram } from "../../config";

/*
 * Root layout of the back-office (outside next-intl: its own dictionary, the language of each
 * account set by the signed-in layout). Never indexed; guarded by proxy.ts then requireAdmin.
 */
export const metadata: Metadata = {
  title: { default: `Back-office · ${monogram(wedding)}`, template: `%s · ${monogram(wedding)}` },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={wedding.locales.default}>
      <body className="min-h-dvh bg-background text-text antialiased">{children}</body>
    </html>
  );
}
