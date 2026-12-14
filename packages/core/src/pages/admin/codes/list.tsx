import { wedding } from "@noces/wedding";
import Link from "next/link";
import { decryptCode } from "../../../access/cipher";
import { listCollectiveCodes } from "../../../admin/codes";
import { adminMetadata, getAdminI18n } from "../../../admin/server";
import { CopyButton } from "../../../admin/ui/copy-button";
import { Badge, ButtonLink, PageTitle } from "../../../admin/ui/ui";
import { getDb } from "../../../db/client";

export const generateMetadata = () => adminMetadata("codes.title");

/** Collective codes as a table; the code's page holds the details. */
export default async function CodesPage() {
  const { t, pick } = await getAdminI18n();
  const rows = await listCollectiveCodes(getDb());
  const levelLabel = (id: string) => {
    const level = wedding.accessLevels.find((l) => l.id === id);
    return level ? pick(level.label) : id;
  };
  return (
    <>
      <PageTitle title={t("codes.title")} intro={t("codes.intro")} action={<ButtonLink href="/admin/codes/new">{t("codes.new")}</ButtonLink>} />
      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-muted">{t("codes.empty")}</p>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-border bg-surface">
          <table className="w-full text-left" data-testid="codes-table">
            <thead className="border-b border-border text-sm tracking-[0.1em] uppercase text-muted">
              <tr>
                <th className="p-4 font-semibold">{t("codes.col.label")}</th>
                <th className="p-4 font-semibold">{t("codes.col.code")}</th>
                <th className="p-4 font-semibold">{t("codes.col.level")}</th>
                <th className="p-4 font-semibold">{t("codes.col.use")}</th>
                <th className="p-4 font-semibold">{t("codes.col.status")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {rows.map(({ code, names }) => {
                const clear = decryptCode(code.codeCipher);
                return (
                  <tr key={code.id} data-testid="code-row">
                    <td className="p-4">
                      <Link href={`/admin/codes/${code.id}`} className="font-semibold underline underline-offset-4">
                        {code.label}
                      </Link>
                    </td>
                    <td className="p-4">
                      {clear ? (
                        <span className="flex items-center gap-3">
                          <code className="tracking-[0.15em]" data-testid="code-row-value">
                            {clear}
                          </code>
                          <CopyButton text={clear} label={t("codes.copyCodeOf", { label: code.label })} />
                        </span>
                      ) : (
                        <span className="text-muted">{t("codes.toReveal")}</span>
                      )}
                    </td>
                    <td className="p-4">{levelLabel(code.level)}</td>
                    <td className="p-4 text-sm text-muted">
                      {code.maxUses ? t("codes.usedMax", { n: code.useCount, max: code.maxUses }) : t("codes.used", { n: code.useCount })}
                      {code.isTest ? null : ` · ${t("codes.names", { n: names })}`}
                    </td>
                    <td className="p-4">
                      <span className="flex flex-wrap gap-1.5">
                        <Badge tone={code.active ? "good" : "muted"}>{t(code.active ? "codes.active" : "codes.inactive")}</Badge>
                        {code.isTest ? <Badge>{t("codes.test")}</Badge> : null}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
