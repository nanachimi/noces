import type { Metadata } from "next";
import type { CSSProperties, ReactNode } from "react";
import { monogram, themeStyle } from "../../config";
import { currentSite } from "../../next/session";

/*
 * Root layout of the back-office (outside next-intl: its own dictionary, the language of each
 * account set by the signed-in layout). Never indexed; guarded by proxy.ts then requireAdmin.
 */
export async function generateMetadata(): Promise<Metadata> {
  const { wedding } = await currentSite();
  return {
    title: { default: `Back-office · ${monogram(wedding)}`, template: `%s · ${monogram(wedding)}` },
    robots: { index: false, follow: false },
  };
}

export default async function AdminRootLayout({ children }: { children: ReactNode }) {
  const { wedding } = await currentSite();
  return (
    <html lang={wedding.locales.default} style={themeStyle(wedding.theme.colors) as CSSProperties}>
      <body className="min-h-dvh bg-background text-text antialiased">{children}</body>
    </html>
  );
}
