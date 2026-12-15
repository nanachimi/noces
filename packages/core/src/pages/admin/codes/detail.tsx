import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { decryptCode } from "../../../access/cipher";
import { MIN_CODE_LENGTH } from "../../../access/code";
import { listCodeEntries } from "../../../access/entries";
import { adminMetadata, getAdminI18n } from "../../../admin/server";
import { CopyButton } from "../../../admin/ui/copy-button";
import { Badge, field, Notice, PageTitle, Panel, primaryButton, secondaryButton } from "../../../admin/ui/ui";
import { weddingDb } from "../../../next/session";
import { accessCodes } from "../../../db/schema";
import { changeCode, renameCode, revealCode, toggleCode, toggleTest } from "./actions";

export const generateMetadata = () => adminMetadata("codes.one");

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const NOTICES = ["created", "disabled", "enabled", "revealed", "renamed", "changed", "test", "askName", "unchanged"];
const ERRORS = ["label", "length", "duplicate", "different", "notFound"];

/** A collective code: the code, rename, change, enable or disable, test flag, names given. */
export default async function CodePage({ params, searchParams }: Props) {
  const { t, date, pick, wedding } = await getAdminI18n();
  const { id } = await params;
  const query = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [code] = await weddingDb((db) => db.select().from(accessCodes).where(eq(accessCodes.id, id)));
  if (!code || code.kind !== "collective") notFound();
  const entries = code.isTest ? [] : await weddingDb((db) => listCodeEntries(db, code.id));
  const clear = decryptCode(code.codeCipher);
  const level = wedding.accessLevels.find((l) => l.id === code.level);
  const notice = typeof query.notice === "string" && NOTICES.includes(query.notice) ? query.notice : null;
  const error = typeof query.error === "string" && ERRORS.includes(query.error) ? query.error : null;
  const hidden = <input type="hidden" name="id" value={code.id} />;

  return (
    <>
      <Link href="/admin/codes" className="mb-2 inline-flex min-h-11 items-center underline underline-offset-4">
        {t("codes.back")}
      </Link>
      <PageTitle
        title={code.label}
        intro={
          <span className="flex flex-wrap gap-1.5">
            <Badge tone={code.active ? "good" : "muted"}>{t(code.active ? "codes.active" : "codes.inactive")}</Badge>
            {level ? <Badge>{pick(level.label)}</Badge> : null}
            {code.isTest ? <Badge>{t("codes.test")}</Badge> : null}
          </span>
        }
      />
      {notice ? <Notice>{t(`codes.notice.${notice}`)}</Notice> : null}
      {error ? <Notice tone="warn">{t(`codes.error.${error}`, { min: MIN_CODE_LENGTH })}</Notice> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]" data-testid="code-card">
        <div className="flex flex-col gap-6">
          <Panel title={t("codes.col.code")}>
            {clear ? (
              <div className="flex flex-wrap items-center gap-4">
                <code className="text-2xl tracking-[0.2em]" data-testid="code-value">
                  {clear}
                </code>
                <CopyButton text={clear} label={t("codes.copyCodeOf", { label: code.label })} />
              </div>
            ) : (
              <form action={revealCode} className="flex flex-col gap-3">
                {hidden}
                <p className="text-sm text-muted">{t("codes.reveal")}</p>
                <input name="code" aria-label={t("codes.col.code")} autoComplete="off" className={field} />
                <div>
                  <button type="submit" className={secondaryButton}>
                    {t("codes.revealButton")}
                  </button>
                </div>
              </form>
            )}
            <p className="mt-4 text-sm text-muted">
              {code.maxUses ? t("codes.usedMax", { n: code.useCount, max: code.maxUses }) : t("codes.used", { n: code.useCount })}
              {code.lastUsedAt ? t("codes.lastUsed", { date: date(code.lastUsedAt) }) : ""}
            </p>
            <p className="mt-2 text-sm text-muted">{t("codes.readOnly")}</p>
          </Panel>

          <Panel title={t("codes.change")}>
            <form action={changeCode} className="flex flex-col gap-3" data-testid="code-change">
              {hidden}
              <label className="flex flex-col gap-1.5">
                <span className="text-sm text-muted">{t("codes.changeHelp")}</span>
                <input name="code" aria-label={t("codes.newCodeFor", { label: code.label })} autoComplete="off" spellCheck={false} className={`${field} tracking-[0.2em] uppercase`} />
              </label>
              <p className="text-sm text-muted">{t("codes.codeRules", { min: MIN_CODE_LENGTH })}</p>
              <div>
                <button type="submit" className={primaryButton}>
                  {t("codes.change")}
                </button>
              </div>
            </form>
          </Panel>

          <Panel>
            <form action={renameCode} className="flex flex-wrap items-end gap-3" data-testid="code-rename">
              {hidden}
              <label className="flex min-w-60 flex-1 flex-col gap-1.5">
                <span className="font-semibold">{t("codes.renameOf", { label: code.label })}</span>
                <input name="label" defaultValue={code.label} maxLength={120} className={field} />
              </label>
              <button type="submit" className={secondaryButton}>
                {t("codes.rename")}
              </button>
            </form>
            <div className="mt-5 flex flex-wrap gap-3" data-testid="code-actions">
              <form action={toggleTest}>
                {hidden}
                <button type="submit" className={secondaryButton}>
                  {t(code.isTest ? "codes.askName" : "codes.markTest")}
                </button>
              </form>
              <form action={toggleCode}>
                {hidden}
                <button type="submit" className={secondaryButton}>
                  {t(code.active ? "codes.disable" : "codes.enable")}
                </button>
              </form>
            </div>
          </Panel>
        </div>

        <Panel title={t("codes.entries")}>
          {code.isTest ? (
            <p className="text-muted">{t("codes.entriesNoneTest")}</p>
          ) : entries.length === 0 ? (
            <p className="text-muted">{t("codes.entriesNone")}</p>
          ) : (
            <ul className="flex flex-col gap-2" data-testid="code-entries">
              {entries.map((entry) => (
                <li key={entry.id} className="flex flex-wrap justify-between gap-2">
                  <span>
                    {entry.firstName} {entry.lastName}
                  </span>
                  <span className="text-sm text-muted">{date(entry.enteredAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
    </>
  );
}
