import { cx } from "@noces/ui";
import { getTranslations } from "next-intl/server";
import { signOut } from "../next/actions";

/** "Sign out": a form, so it works without JavaScript. Its colour follows the surrounding text unless `className` says otherwise. */
export async function SignOutButton({ locale, className }: { locale: string; className?: string }) {
  const t = await getTranslations({ locale, namespace: "core" });
  return (
    <form action={signOut}>
      <input type="hidden" name="locale" value={locale} />
      <button
        type="submit"
        className={cx("inline-flex min-h-11 items-center text-sm underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink", className)}
      >
        {t("logout")}
      </button>
    </form>
  );
}
