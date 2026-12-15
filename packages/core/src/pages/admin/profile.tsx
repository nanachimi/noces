import { eq } from "drizzle-orm";
import { UI_LOCALES } from "../../config/schema";
import { LANGUAGE_NAMES } from "../../i18n/locales";
import { ADMIN_PASSWORD_MIN } from "../../admin/auth";
import { adminMetadata, getAdminI18n } from "../../admin/server";
import { Button, Card, Input, Notice, PageTitle } from "@noces/ui";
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
      {notice ? <Notice className="mb-6">{t(`profile.${notice}`)}</Notice> : null}
      {error ? <Notice tone="warning" className="mb-6">{t(`profile.error.${error}`, { min: ADMIN_PASSWORD_MIN })}</Notice> : null}
      <div className="grid max-w-3xl gap-6">
        <Card title={t("profile.account")}>
          <form action={renameAdmin} className="flex flex-col gap-4">
            <label className={label}>
              <span className="font-semibold">{t("profile.name")}</span>
              <Input name="name" defaultValue={admin.name} required maxLength={80} autoComplete="name"  />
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
              <Button type="submit" caps>
                {t("profile.save")}
              </Button>
            </div>
          </form>
        </Card>
        <Card title={t("profile.language")}>
          <form action={setAdminLocale} className="flex flex-col gap-4">
            <p className="text-sm text-muted">{t("profile.languageHelp")}</p>
            <div className="flex flex-wrap gap-2">
              {UI_LOCALES.map((locale) => (
                <label key={locale} lang={locale} className="flex min-h-11 items-center gap-3 rounded-field border border-border px-4 has-[:checked]:border-text">
                  <input type="radio" name="locale" value={locale} defaultChecked={admin.locale === locale} className="size-4 accent-primary" />
                  {LANGUAGE_NAMES[locale]}
                </label>
              ))}
            </div>
            <div>
              <Button type="submit" caps>
                {t("profile.languageSave")}
              </Button>
            </div>
          </form>
        </Card>
        <Card title={t("profile.password")}>
          <form action={changePassword} className="flex flex-col gap-4" data-testid="password-form">
            <label className={label}>
              <span className="font-semibold">{t("profile.currentPassword")}</span>
              <Input name="current" type="password" required autoComplete="current-password"  />
            </label>
            <label className={label}>
              <span className="font-semibold">{t("profile.newPassword")}</span>
              <span className="text-sm text-muted">{t("profile.newPasswordHelp", { min: ADMIN_PASSWORD_MIN })}</span>
              <Input name="next" type="password" required minLength={ADMIN_PASSWORD_MIN} autoComplete="new-password"  />
            </label>
            <label className={label}>
              <span className="font-semibold">{t("profile.confirmPassword")}</span>
              <Input name="confirm" type="password" required autoComplete="new-password"  />
            </label>
            <div>
              <Button type="submit" caps>
                {t("profile.changePassword")}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </>
  );
}
