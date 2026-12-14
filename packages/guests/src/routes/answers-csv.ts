import { audit, getAdmin } from "@noces/core/admin/server";
import { adminTranslator } from "@noces/core/admin/i18n";
import { pickText } from "@noces/core/config";
import { getDb } from "@noces/core/db";
import { wedding } from "@noces/wedding";
import { answersCsv } from "../invitations/report";
import { listInvitations } from "../invitations/store";
import { askedCelebrations, levelShows } from "../server";

/**
 * GET /admin/answers/export: every person of every invitation and their answers, as CSV, in the
 * account's language. Back-office only (proxy, then the account read again); recorded in the journal.
 */
export async function GET() {
  const admin = await getAdmin();
  if (!admin) return new Response("Unauthorized", { status: 401 });
  const { t } = adminTranslator(admin.locale, wedding.timeZone);
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: wedding.timeZone, year: "numeric", month: "2-digit", day: "2-digit" });
  const rows = await listInvitations(getDb());
  const csv = answersCsv(
    rows,
    askedCelebrations().map((c) => ({ id: c.id, title: pickText(c.title, admin.locale, wedding.locales.default) })),
    levelShows,
    {
      invitation: t("answers.csv.invitation"),
      firstName: t("answers.csv.firstName"),
      lastName: t("answers.csv.lastName"),
      child: t("answers.csv.child"),
      answeredAt: t("answers.csv.answeredAt"),
      yes: t("answers.csv.yes"),
      no: t("answers.csv.no"),
      notInvited: t("answers.csv.notInvited"),
    },
    (value) => day.format(value),
  );
  await audit(admin, { action: "answers.export" });
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${wedding.id}-answers-${day.format(new Date())}.csv"`,
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
