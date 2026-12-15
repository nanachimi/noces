import { journalRows } from "../../admin/journal";
import { adminMetadata, getAdminI18n } from "../../admin/server";
import { PageTitle } from "../../admin/ui/ui";
import { weddingDb } from "../../next/session";

export const generateMetadata = () => adminMetadata("journal.title");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

/** Journal: back-office actions and entries with a collective code, newest first, 100 per page. */
export default async function JournalPage({ searchParams }: Props) {
  const { t, date } = await getAdminI18n();
  const raw = (await searchParams).before;
  const before = typeof raw === "string" && !Number.isNaN(Date.parse(raw)) ? new Date(raw) : undefined;
  const rows = await weddingDb((db) => journalRows(db, { before, limit: 100 }));
  const last = rows.at(-1);
  return (
    <>
      <PageTitle title={t("journal.title")} intro={t("journal.intro")} />
      {rows.length === 0 ? (
        <p className="text-muted">{t("journal.empty")}</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-surface" data-testid="audit-log">
          {rows.map((row, i) => (
            <li key={i} className="grid gap-1 p-4 sm:grid-cols-[12rem_10rem_1fr] sm:gap-4">
              <time dateTime={row.at.toISOString()} className="text-sm text-muted">
                {date(row.at)}
              </time>
              <span className="text-sm font-semibold">{row.kind === "admin" ? (row.author ?? t("journal.system")) : t("journal.guest")}</span>
              <span>{row.kind === "admin" ? t(`journal.action.${row.action}`, row.params) : t("journal.entry", { name: row.name, label: row.label })}</span>
            </li>
          ))}
        </ol>
      )}
      {rows.length === 100 && last ? (
        <a href={`/admin/journal?before=${encodeURIComponent(last.at.toISOString())}`} className="mt-4 inline-flex min-h-11 items-center underline underline-offset-4">
          {t("journal.older")}
        </a>
      ) : null}
    </>
  );
}
