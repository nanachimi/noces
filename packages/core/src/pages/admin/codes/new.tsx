import { wedding } from "@noces/wedding";
import Link from "next/link";
import { MIN_CODE_LENGTH } from "../../../access/code";
import { adminMetadata, getAdminI18n } from "../../../admin/server";
import { PageTitle } from "../../../admin/ui/ui";
import { CodeForm } from "./form";

export const generateMetadata = () => adminMetadata("codes.newTitle");

export default async function NewCodePage() {
  const { t, pick } = await getAdminI18n();
  return (
    <>
      <Link href="/admin/codes" className="mb-2 inline-flex min-h-11 items-center underline underline-offset-4">
        {t("codes.back")}
      </Link>
      <PageTitle title={t("codes.newTitle")} intro={t("codes.readOnly")} />
      <CodeForm levels={wedding.accessLevels.map((l) => ({ id: l.id, label: pick(l.label) }))} minLength={MIN_CODE_LENGTH} />
    </>
  );
}
