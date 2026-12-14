"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { changeAdminPassword, cleanAdminName } from "../../admin/profile";
import { isAdminLocale } from "../../admin/i18n";
import { audit, requireAdmin } from "../../admin/server";
import { getDb } from "../../db/client";
import { adminUsers } from "../../db/schema";

export async function renameAdmin(form: FormData) {
  const admin = await requireAdmin();
  const name = cleanAdminName(form.get("name"));
  if (!name) redirect("/admin/profile?error=name");
  await getDb().update(adminUsers).set({ name }).where(eq(adminUsers.id, admin.id));
  await audit(admin, { action: "profile.rename", targetType: "admin", targetId: admin.id, params: { name } });
  revalidatePath("/admin", "layout");
  redirect("/admin/profile?notice=saved");
}

export async function changePassword(form: FormData) {
  const admin = await requireAdmin();
  const result = await changeAdminPassword(getDb(), admin.id, {
    current: String(form.get("current") ?? ""),
    next: String(form.get("next") ?? ""),
    confirm: String(form.get("confirm") ?? ""),
  });
  if (!result.ok) redirect(`/admin/profile?error=${result.error}`);
  await audit(admin, { action: "profile.password", targetType: "admin", targetId: admin.id });
  redirect("/admin/profile?notice=passwordChanged");
}

export async function setAdminLocale(form: FormData) {
  const admin = await requireAdmin();
  const locale = form.get("locale");
  if (!isAdminLocale(locale)) redirect("/admin/profile");
  await getDb().update(adminUsers).set({ locale }).where(eq(adminUsers.id, admin.id));
  await audit(admin, { action: "profile.locale", targetType: "admin", targetId: admin.id, params: { locale } });
  revalidatePath("/admin", "layout");
  redirect("/admin/profile?notice=languageChanged");
}
