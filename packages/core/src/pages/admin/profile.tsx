import { eq } from "drizzle-orm";
import { UI_LOCALES } from "../../config/schema";
import { LANGUAGE_NAMES } from "../../i18n/locales";
import { ADMIN_PASSWORD_MIN } from "../../admin/auth";
import { adminMetadata, getAdminI18n } from "../../admin/server";
import { field, Notice, PageTitle, Panel, primaryButton } from "../../admin/ui/ui";
import { getDb } from "../../db/client";
import { adminUsers } from "../../db/schema";
import { changePassword, renameAdmin, setAdminLocale } from "./profile-actions";

export const generateMetadata = () => adminMetadata("profile.title");

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };
const NOTICES = ["saved", "passwordChanged", "languageChanged"];
const ERRORS = ["name", "current", "short", "different", "same"];

/** Profile: name, back-office language, password (current password required). */
export default async function ProfilePage({ searchParams }: Props) {
  const { admin, t, date } = await getAdminI18n();
  const query = await searchParams;
  const [user] = await getDb().select({ createdAt: adminUsers.createdAt, lastLoginAt: adminUsers.lastLoginAt }).from(adminUsers).where(eq(adminUsers.id, admin.id));
  const notice = typeof query.notice === "string" && NOTICES.includes(query.notice) ? query.notice : null;
  const error = typeof query.error === "string" && ERRORS.includes(query.error) ? query.error : null;
  const label = "flex flex-col gap-1.5";
  return (
    <>
      <PageTitle title={t("profile.title")} />
      {notice ? <Notice>{t(`profile.${notice}`)}</Notice> : null}
      {error ? <Notice tone="warn">{t(`profile.error.${error}`, { min: ADMIN_PASSWORD_MIN })}</Notice> : null}
      <div className="grid max-w-3xl gap-6">
        <Panel title={t("profile.account")}>
          <form action={renameAdmin} className="flex flex-col gap-4">
            <label className={label}>
              <span className="font-semibold">{t("profile.name")}</span>
              <input name="name" defaultValue={admin.name} required maxLength={80} autoComplete="name" className={field} />
            </label>
            <p className="text-sm text-muted">
              {admin.email} · {t("profile.emailNote")}
            </p>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-muted">
              <dt>{t("profile.createdAt")}</dt>
              <dd>{date(user?.createdAt)}</dd>
              <dt>{t("profile.lastLogin")}</dt>
              <dd>{date(user?.lastLoginAt)}</dd>
            </dl>
            <div>
              <button type="submit" className={primaryButton}>
                {t("profile.save")}
              </button>
            </div>
          </form>
        </Panel>
        <Panel title={t("profile.language")}>
          <form action={setAdminLocale} className="flex flex-col gap-4">
            <p className="text-sm text-muted">{t("profile.languageHelp")}</p>
            <div className="flex flex-wrap gap-2">
              {UI_LOCALES.map((locale) => (
                <label key={locale} lang={locale} className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-4 has-[:checked]:border-text">
                  <input type="radio" name="locale" value={locale} defaultChecked={admin.locale === locale} className="size-4 accent-current" />
                  {LANGUAGE_NAMES[locale]}
                </label>
              ))}
            </div>
            <div>
              <button type="submit" className={primaryButton}>
                {t("profile.languageSave")}
              </button>
            </div>
          </form>
        </Panel>
        <Panel title={t("profile.password")}>
          <form action={changePassword} className="flex flex-col gap-4" data-testid="password-form">
            <label className={label}>
              <span className="font-semibold">{t("profile.currentPassword")}</span>
              <input name="current" type="password" required autoComplete="current-password" className={field} />
            </label>
            <label className={label}>
              <span className="font-semibold">{t("profile.newPassword")}</span>
              <span className="text-sm text-muted">{t("profile.newPasswordHelp", { min: ADMIN_PASSWORD_MIN })}</span>
              <input name="next" type="password" required minLength={ADMIN_PASSWORD_MIN} autoComplete="new-password" className={field} />
            </label>
            <label className={label}>
              <span className="font-semibold">{t("profile.confirmPassword")}</span>
              <input name="confirm" type="password" required autoComplete="new-password" className={field} />
            </label>
            <div>
              <button type="submit" className={primaryButton}>
                {t("profile.changePassword")}
              </button>
            </div>
          </form>
        </Panel>
      </div>
    </>
  );
}
