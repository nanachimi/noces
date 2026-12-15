import { adminMetadata, getAdminI18n } from "@noces/core/admin/server";
import { Badge, CopyButton, Notice, PageTitle, Panel, primaryButton, secondaryButton } from "@noces/core/admin/ui";
import { weddingDb } from "@noces/core/server";
import Link from "next/link";
import { notFound } from "next/navigation";
import { mailtoUrl, whatsappUrl } from "../../invitations/message";
import { stageOf } from "../../invitations/report";
import { getInvitation } from "../../invitations/store";
import { askedCelebrations, guestsSite, invitationMessage, invitationOptions, invitationUrl, languageOptions, levelShows } from "../../server";
import { deleteInvitationAction, markSentAction, regenerateLinkAction } from "./actions";
import { InvitationForm } from "./invitation-form";

export const generateMetadata = () => adminMetadata("invitations.one");

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };
const NOTICES = ["created", "updated", "updatedKept", "regenerated", "sent", "confirm"];
const linkClass = "inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-text/30 bg-surface px-5 text-xs font-semibold tracking-[0.2em] uppercase text-text hover:border-text";

/** An invitation: its link and message to send, its answer, its details, deletion. */
export default async function InvitationPage({ params, searchParams }: Props) {
  const { t, date, pick, locale } = await getAdminI18n();
  const { wedding, config } = await guestsSite();
  const { id } = await params;
  const query = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const row = await weddingDb((db) => getInvitation(db, id));
  if (!row) notFound();
  const { household, link, people } = row;
  const level = wedding.accessLevels.find((l) => l.id === household.level);
  const notice = typeof query.notice === "string" && NOTICES.includes(query.notice) ? query.notice : null;
  const url = link ? await invitationUrl(link.codeId, household.locale) : null;
  const message = url ? invitationMessage(wedding, config, household.name, url, household.locale) : null;
  const language = languageOptions(wedding, locale).find((l) => l.id === household.locale)?.label ?? household.locale;
  const celebrations = askedCelebrations(wedding).filter((c) => levelShows(wedding)(household.level, c.id));
  const hidden = <input type="hidden" name="id" value={household.id} />;
  const stage = stageOf(row);
  const adults = people.filter((p) => !p.isChild);
  const children = people.filter((p) => p.isChild);
  const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`.trim();

  return (
    <>
      <Link href="/admin/invitations" className="mb-2 inline-flex min-h-11 items-center underline underline-offset-4">
        {t("invitations.back")}
      </Link>
      <PageTitle
        title={household.name}
        intro={
          <span className="flex flex-wrap gap-1.5">
            <Badge tone={stage === "answered" ? "good" : stage === "toSend" ? "muted" : "neutral"}>{t(`invitations.stage.${stage}`)}</Badge>
            {level ? <Badge>{pick(level.label)}</Badge> : null}
            <Badge>{t("invitations.people", { adults: household.adults, children: household.children })}</Badge>
          </span>
        }
      />
      {notice ? <Notice tone={notice === "confirm" ? "warn" : "info"}>{t(`invitations.notice.${notice}`)}</Notice> : null}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <div className="flex flex-col gap-6">
          <Panel title={t("invitations.link")}>
            {url && link && message ? (
              <div className="flex flex-col gap-4" data-testid="invitation-link">
                <p className="text-sm text-muted">{t("invitations.linkHelp", { level: level ? pick(level.label) : household.level })}</p>
                <div className="flex flex-wrap items-center gap-3">
                  <code className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm break-all" data-testid="invitation-url">
                    {url}
                  </code>
                  <CopyButton text={url} label={t("invitations.copyLink", { name: household.name })} />
                </div>
                <h3 className="mt-2 font-semibold">{t("invitations.messageTitle", { language })}</h3>
                <pre className="rounded-lg border border-border bg-background p-4 font-sans text-base whitespace-pre-wrap" lang={household.locale} data-testid="invitation-message">
                  {message.text}
                </pre>
                <div className="flex flex-wrap gap-3">
                  <CopyButton text={message.text} label={t("invitations.copyMessage", { name: household.name })} />
                  {household.phone ? (
                    <a href={whatsappUrl(household.phone, message.text)} target="_blank" rel="noopener noreferrer" className={linkClass}>
                      {t("invitations.whatsapp")}
                    </a>
                  ) : null}
                  {household.email ? (
                    <a href={mailtoUrl(household.email, message.subject, message.text)} className={linkClass}>
                      {t("invitations.email")}
                    </a>
                  ) : null}
                </div>
                {!household.phone && !household.email ? <p className="text-sm text-muted">{t("invitations.noContact")}</p> : null}
                <div className="flex flex-col gap-1 border-t border-border pt-4 text-sm text-muted" data-testid="invitation-tracking">
                  <p>{link.sentAt ? t("invitations.sentOn", { date: date(link.sentAt) }) : t("invitations.notSent")}</p>
                  <p>{link.lastUsedAt ? t("invitations.openedOn", { n: link.useCount, date: date(link.lastUsedAt) }) : t("invitations.notOpened")}</p>
                </div>
                <div className="flex flex-wrap gap-3">
                  {link.sentAt ? null : (
                    <form action={markSentAction}>
                      {hidden}
                      <button type="submit" className={primaryButton}>
                        {t("invitations.markSent")}
                      </button>
                    </form>
                  )}
                  <form action={regenerateLinkAction} className="flex flex-col gap-1">
                    {hidden}
                    <button type="submit" className={secondaryButton}>
                      {t("invitations.regenerate")}
                    </button>
                  </form>
                </div>
                <p className="text-sm text-muted">{t("invitations.regenerateHelp")}</p>
              </div>
            ) : (
              <form action={regenerateLinkAction} className="flex flex-col gap-3">
                {hidden}
                <p className="text-muted">{t("invitations.noLink")}</p>
                <div>
                  <button type="submit" className={primaryButton}>
                    {t("invitations.regenerate")}
                  </button>
                </div>
              </form>
            )}
          </Panel>

          <Panel title={t("invitations.editTitle")}>
            <InvitationForm
              id={household.id}
              answered={household.answeredAt !== null}
              initial={{
                name: household.name,
                level: household.level,
                locale: household.locale,
                adultNames: adults.map(fullName).join("\n"),
                childNames: children.map(fullName).join("\n"),
                adults: String(household.adults),
                children: String(household.children),
                email: household.email ?? "",
                phone: household.phone ?? "",
                notes: household.notes ?? "",
              }}
              levels={wedding.accessLevels.map((l) => ({ id: l.id, label: pick(l.label) }))}
              locales={languageOptions(wedding, locale)}
              maxPeople={invitationOptions(wedding).maxPeople}
            />
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel title={t("invitations.answerTitle")}>
            {household.answeredAt ? (
              <div className="flex flex-col gap-3" data-testid="invitation-answer">
                <p className="text-sm text-muted">{t("invitations.answeredOn", { date: date(household.answeredAt) })}</p>
                <ul className="flex flex-col gap-3">
                  {people.map((person) => (
                    <li key={person.id}>
                      <p className="font-semibold">
                        {fullName(person)}
                        {person.isChild ? <span className="font-normal text-muted"> · {t("invitations.child")}</span> : null}
                      </p>
                      <dl className="grid grid-cols-[auto_1fr] gap-x-4 text-sm">
                        {celebrations.map((c) => (
                          <div key={c.id} className="contents">
                            <dt className="text-muted">{pick(c.title)}</dt>
                            <dd>{person.attending[c.id] === true ? t("invitations.coming") : person.attending[c.id] === false ? t("invitations.notComing") : "—"}</dd>
                          </div>
                        ))}
                      </dl>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="text-muted">{t("invitations.notAnswered")}</p>
            )}
          </Panel>

          {household.notes ? (
            <Panel title={t("invitations.form.notes")}>
              <p className="whitespace-pre-wrap">{household.notes}</p>
            </Panel>
          ) : null}

          <Panel title={t("invitations.delete")}>
            <form action={deleteInvitationAction} className="flex flex-col gap-3" data-testid="invitation-delete">
              {hidden}
              <p className="text-sm text-muted">{t("invitations.deleteHelp")}</p>
              <label className="flex min-h-11 items-center gap-3">
                <input type="checkbox" name="confirm" className="size-5 accent-current" />
                {t("invitations.deleteConfirm")}
              </label>
              <div>
                <button type="submit" className={secondaryButton}>
                  {t("invitations.delete")}
                </button>
              </div>
            </form>
          </Panel>
        </div>
      </div>
    </>
  );
}
