import { getTranslations } from "next-intl/server";
import { signOut } from "../next/actions";

export async function SignOutButton({ locale, className }: { locale: string; className?: string }) {
  const t = await getTranslations({ locale, namespace: "core" });
  return (
    <form action={signOut}>
      <input type="hidden" name="locale" value={locale} />
      <button type="submit" className={className ?? "inline-flex min-h-11 items-center underline underline-offset-4"}>
        {t("logout")}
      </button>
    </form>
  );
}
