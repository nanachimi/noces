import { adminMetadata, getAdminI18n } from "@noces/core/admin/server";
import { PageTitle } from "@noces/core/admin/ui";
import Link from "next/link";
import { guestsSite, invitationOptions, languageOptions } from "../../server";
import { InvitationForm } from "./invitation-form";

export const generateMetadata = () => adminMetadata("invitations.newTitle");

export default async function NewInvitationPage() {
  const { t, pick, locale } = await getAdminI18n();
  const { wedding } = await guestsSite();
  return (
    <>
      <Link href="/admin/invitations" className="mb-2 inline-flex min-h-11 items-center underline underline-offset-4">
        {t("invitations.back")}
      </Link>
      <PageTitle title={t("invitations.newTitle")} />
      <InvitationForm
        initial={{ locale: wedding.locales.default }}
        levels={wedding.accessLevels.map((l) => ({ id: l.id, label: pick(l.label) }))}
        locales={languageOptions(wedding, locale)}
        maxPeople={invitationOptions(wedding).maxPeople}
      />
    </>
  );
}
