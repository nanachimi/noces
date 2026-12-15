import { adminMetadata, getAdminI18n } from "@noces/core/admin/server";
import { Badge, ButtonLink, field, Notice, PageTitle, secondaryButton, Stat } from "@noces/core/admin/ui";
import { weddingDb } from "@noces/core/server";
import Link from "next/link";
import { invitedCount, matchesQuery, STAGES, type Stage, stageOf } from "../../invitations/report";
import { listInvitations } from "../../invitations/store";
import { guestsSite } from "../../server";

export const generateMetadata = () => adminMetadata("invitations.title");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

const isStage = (value: unknown): value is Stage => typeof value === "string" && (STAGES as readonly string[]).includes(value);

/** Invitations: figures, filters by stage, search, then one line per household. */
export default async function InvitationsPage({ searchParams }: Props) {
  const { t, pick } = await getAdminI18n();
  const { wedding } = await guestsSite();
  const query = await searchParams;
  const stage = isStage(query.stage) ? query.stage : null;
  const q = typeof query.q === "string" ? query.q.slice(0, 100) : "";
  const rows = await weddingDb(listInvitations);
  const stages = rows.map(stageOf);
  const shown = rows.filter((row, i) => (!stage || stages[i] === stage) && matchesQuery(row, q));
  const answered = stages.filter((s) => s === "answered").length;
  const levelLabel = (id: string) => {
    const level = wedding.accessLevels.find((l) => l.id === id);
    return level ? pick(level.label) : id;
  };
  const href = (next: Stage | null) => {
    const params = new URLSearchParams();
    if (next) params.set("stage", next);
    if (q) params.set("q", q);
    const search = params.toString();
    return search ? `/admin/invitations?${search}` : "/admin/invitations";
  };
  const filters: { key: Stage | null; label: string; n: number }[] = [
    { key: null, label: "invitations.filter.all", n: rows.length },
    ...STAGES.map((key) => ({ key, label: `invitations.filter.${key}`, n: stages.filter((s) => s === key).length })),
  ];

  return (
    <>
      <PageTitle title={t("invitations.title")} intro={t("invitations.intro")} action={<ButtonLink href="/admin/invitations/new">{t("invitations.new")}</ButtonLink>} />
      {query.notice === "deleted" ? <Notice>{t("invitations.notice.deleted")}</Notice> : null}

      <div className="mb-6 grid gap-4 sm:grid-cols-3" data-testid="invitations-stats">
        <Stat label={t("invitations.stat.households")} value={rows.length} />
        <Stat label={t("invitations.stat.people")} value={rows.reduce((sum, r) => sum + invitedCount(r), 0)} />
        <Stat label={t("invitations.stat.answered")} value={answered} hint={t("invitations.stat.answeredHint", { n: answered, total: rows.length })} />
      </div>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted">{t("invitations.empty")}</p>
      ) : (
        <>
          <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <nav aria-label={t("invitations.filterLabel")}>
              <ul className="flex flex-wrap gap-2">
                {filters.map((filter) => (
                  <li key={filter.label}>
                    <Link
                      href={href(filter.key)}
                      aria-current={filter.key === stage ? "page" : undefined}
                      className="inline-flex min-h-11 items-center rounded-full border border-border px-4 text-sm aria-[current=page]:border-text aria-[current=page]:bg-primary aria-[current=page]:text-on-primary"
                    >
                      {t(filter.label, { n: filter.n })}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
            <form role="search" className="flex gap-2" action="/admin/invitations">
              {stage ? <input type="hidden" name="stage" value={stage} /> : null}
              <label className="sr-only" htmlFor="invitations-q">
                {t("invitations.search")}
              </label>
              <input id="invitations-q" name="q" type="search" defaultValue={q} placeholder={t("invitations.search")} className={`${field} min-h-11 text-base`} />
              <button type="submit" className={secondaryButton}>
                {t("invitations.searchButton")}
              </button>
            </form>
          </div>

          {shown.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted">{t("invitations.noMatch")}</p>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
              <table className="w-full text-left" data-testid="invitations-table">
                <thead className="border-b border-border text-sm tracking-[0.1em] uppercase text-muted">
                  <tr>
                    <th className="p-4 font-semibold">{t("invitations.col.name")}</th>
                    <th className="p-4 font-semibold">{t("invitations.col.people")}</th>
                    <th className="p-4 font-semibold">{t("invitations.col.level")}</th>
                    <th className="p-4 font-semibold">{t("invitations.col.stage")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {shown.map((row) => {
                    const named = row.people.map((p) => `${p.firstName} ${p.lastName}`.trim());
                    const s = stageOf(row);
                    const adults = row.household.answeredAt ? row.people.filter((p) => !p.isChild).length : row.household.adults;
                    const children = row.household.answeredAt ? row.people.filter((p) => p.isChild).length : row.household.children;
                    const unnamed = row.household.answeredAt ? 0 : row.household.adults + row.household.children - row.people.length;
                    return (
                      <tr key={row.household.id} data-testid="invitation-row">
                        <td className="p-4">
                          <Link href={`/admin/invitations/${row.household.id}`} className="font-semibold underline underline-offset-4">
                            {row.household.name}
                          </Link>
                          {named.length > 0 ? <p className="mt-1 text-sm text-muted">{named.join(", ")}</p> : null}
                        </td>
                        <td className="p-4 text-sm">
                          {t("invitations.people", { adults, children })}
                          {unnamed > 0 ? <span className="block text-muted">{t("invitations.unnamed", { n: unnamed })}</span> : null}
                        </td>
                        <td className="p-4">{levelLabel(row.household.level)}</td>
                        <td className="p-4">
                          <Badge tone={s === "answered" ? "good" : s === "toSend" ? "muted" : "neutral"}>{t(`invitations.stage.${s}`)}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
