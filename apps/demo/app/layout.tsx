import type { Metadata } from "next";
import type { ReactNode } from "react";
import { monogram } from "@noces/core/config";
import { wedding } from "@/wedding.config";

export const metadata: Metadata = {
  title: monogram(wedding),
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang={wedding.locales.default}>
      <body>{children}</body>
    </html>
  );
}
