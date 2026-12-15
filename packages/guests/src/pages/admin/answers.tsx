import { adminMetadata, getAdminI18n } from "@noces/core/admin/server";
import { buttonClass, Card, EmptyState, PageTitle } from "@noces/ui";
import { weddingDb } from "@noces/core/server";
import { formatLongDate } from "@noces/core/format";
import { tallies } from "../../invitations/report";
import { listInvitations } from "../../invitations/store";
import { askedCelebrations, guestsSite, levelShows } from "../../server";

export const generateMetadata = () => adminMetadata("answers.title");

const secondary = buttonClass({ variant: "secondary", size: "sm", caps: true });

/** For each celebration that asks for an answer: who comes, who does not, how many have not answered. */
export default async function AnswersPage() {
  const { t, pick, locale } = await getAdminI18n();
  const { wedding } = await guestsSite();
  const celebrations = askedCelebrations(wedding);
  const rows = await weddingDb(listInvitations);
  const counts = tallies(
    rows,
    celebrations.map((c) => c.id),
    levelShows(wedding),
  );
  const split = (list: { isChild: boolean }[]) => ({ adults: list.filter((p) => !p.isChild).length, children: list.filter((p) => p.isChild).length });

  return (
    <>
      <PageTitle
        title={t("answers.title")}
        intro={t("answers.intro")}
        action={
          celebrations.length > 0 ? (
            <a href="/admin/answers/export" className={secondary} download>
              {t("answers.export")}
            </a>
          ) : null
        }
      />
      {celebrations.length === 0 ? <EmptyState>{t("answers.none")}</EmptyState> : null}
      <div className="flex flex-col gap-6">
        {celebrations.map((celebration, i) => {
          const tally = counts[i]!;
          return (
            <Card key={celebration.id} title={`${pick(celebration.title)} · ${formatLongDate(celebration.date, locale)}`}>
              <div className="grid gap-6 md:grid-cols-3" data-testid={`answers-${celebration.id}`}>
                <section>
                  <h3 className="font-semibold">{t("answers.coming")}</h3>
                  <p className="font-display text-4xl" data-testid="answers-coming">
                    {tally.coming.length}
                  </p>
                  <p className="text-sm text-muted">{t("answers.counts", split(tally.coming))}</p>
                  {tally.coming.length > 0 ? (
                    <ul className="mt-3 flex flex-col gap-1 text-sm">
                      {tally.coming.map((p, k) => (
                        <li key={k}>
                          {p.name}
                          <span className="text-muted">
                            {" · "}
                            {p.household}
                            {p.isChild ? ` · ${t("invitations.child")}` : ""}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-muted">{t("answers.nobody")}</p>
                  )}
                </section>
                <section>
                  <h3 className="font-semibold">{t("answers.declined")}</h3>
                  <p className="font-display text-4xl">{tally.declined.length}</p>
                  <ul className="mt-3 flex flex-col gap-1 text-sm">
                    {tally.declined.map((p, k) => (
                      <li key={k}>
                        {p.name}
                        <span className="text-muted">
                          {" · "}
                          {p.household}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
                <section>
                  <h3 className="font-semibold">{t("answers.waiting")}</h3>
                  <p className="font-display text-4xl" data-testid="answers-waiting">
                    {tally.waiting}
                  </p>
                  <p className="text-sm text-muted">{t("answers.waitingHint")}</p>
                </section>
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
