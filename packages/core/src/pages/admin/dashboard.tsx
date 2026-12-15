import { codesSummary } from "../../admin/codes";
import { firstName } from "../../admin/profile";
import { adminMetadata, getAdminI18n } from "../../admin/server";
import { PageTitle, Stat } from "../../admin/ui/ui";
import { weddingDb } from "../../next/session";

export const generateMetadata = () => adminMetadata("dashboard.title");

/** Dashboard: core figures; modules add their own tiles in later phases. */
export default async function DashboardPage() {
  const { admin, t } = await getAdminI18n();
  const codes = await weddingDb(codesSummary);
  return (
    <>
      <PageTitle title={t("dashboard.hello", { name: firstName(admin.name) })} intro={t("dashboard.intro")} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" data-testid="dashboard">
        <Stat label={t("dashboard.codes")} value={codes.active} hint={t("dashboard.codesHint", { total: codes.total, uses: codes.uses })} href="/admin/codes" />
        <Stat label={t("dashboard.entries")} value={codes.entries} hint={t("dashboard.entriesHint")} href="/admin/journal" />
      </div>
    </>
  );
}
