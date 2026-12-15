import Link from "next/link";
import { decryptCode } from "../../../access/cipher";
import { listCollectiveCodes } from "../../../admin/codes";
import { adminMetadata, getAdminI18n } from "../../../admin/server";
import { CopyButton } from "../../../admin/ui/copy-button";
import { Badge, ButtonLink, EmptyState, PageTitle, Table, TBody, Td, Th, THead } from "@noces/ui";
import { weddingDb } from "../../../next/session";

export const generateMetadata = () => adminMetadata("codes.title");

/** Collective codes as a table; the code's page holds the details. */
export default async function CodesPage() {
  const { t, pick, wedding } = await getAdminI18n();
  const rows = await weddingDb(listCollectiveCodes);
  const levelLabel = (id: string) => {
    const level = wedding.accessLevels.find((l) => l.id === id);
    return level ? pick(level.label) : id;
  };
  return (
    <>
      <PageTitle title={t("codes.title")} intro={t("codes.intro")} action={<ButtonLink href="/admin/codes/new" caps>{t("codes.new")}</ButtonLink>} />
      {rows.length === 0 ? (
        <EmptyState>{t("codes.empty")}</EmptyState>
      ) : (
        <Table data-testid="codes-table">
            <THead>
              <tr>
                <Th>{t("codes.col.label")}</Th>
                <Th>{t("codes.col.code")}</Th>
                <Th>{t("codes.col.level")}</Th>
                <Th>{t("codes.col.use")}</Th>
                <Th>{t("codes.col.status")}</Th>
              </tr>
            </THead>
            <TBody>
              {rows.map(({ code, names }) => {
                const clear = decryptCode(code.codeCipher);
                return (
                  <tr key={code.id} data-testid="code-row">
                    <Td>
                      <Link href={`/admin/codes/${code.id}`} className="font-semibold underline underline-offset-4">
                        {code.label}
                      </Link>
                    </Td>
                    <Td>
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
                    </Td>
                    <Td>{levelLabel(code.level)}</Td>
                    <Td className="text-sm text-muted">
                      {code.maxUses ? t("codes.usedMax", { n: code.useCount, max: code.maxUses }) : t("codes.used", { n: code.useCount })}
                      {code.isTest ? null : ` · ${t("codes.names", { n: names })}`}
                    </Td>
                    <Td>
                      <span className="flex flex-wrap gap-1.5">
                        <Badge tone={code.active ? "good" : "muted"}>{t(code.active ? "codes.active" : "codes.inactive")}</Badge>
                        {code.isTest ? <Badge>{t("codes.test")}</Badge> : null}
                      </span>
                    </Td>
                  </tr>
                );
              })}
            </TBody>
          </Table>
      )}
    </>
  );
}
