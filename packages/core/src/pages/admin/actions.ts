"use server";

import { eq } from "drizzle-orm";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { clientIp, hashIp } from "../../access/client-ip";
import { verifyAdminLogin } from "../../admin/auth";
import { ADMIN_LOGIN_PATH, audit, clearAdminCookie, getAdmin, setAdminCookie } from "../../admin/server";
import { getDb } from "../../db/client";
import { currentSite } from "../../next/session";
import { adminUsers } from "../../db/schema";

export type LoginState = { error: "invalid" | "rate_limited" | null; email: string };

/** Minimal duration of an answer: nothing tells an unknown account from a wrong password. */
const MIN_DURATION_MS = 800;

export async function signIn(_previous: LoginState, form: FormData): Promise<LoginState> {
  const started = Date.now();
  const email = String(form.get("email") ?? "").slice(0, 200);
  const password = String(form.get("password") ?? "").slice(0, 200);
  const site = await currentSite();
  const result = await verifyAdminLogin(getDb(), { email, password, ipHash: hashIp(clientIp(await headers())), weddingId: site.id });
  const wait = MIN_DURATION_MS - (Date.now() - started);
  if (wait > 0) await new Promise((resolve) => setTimeout(resolve, wait));
  if (!result.ok) return { error: result.reason, email };
  await setAdminCookie(result.adminId);
  const [user] = await getDb().select({ id: adminUsers.id, email: adminUsers.email }).from(adminUsers).where(eq(adminUsers.id, result.adminId));
  if (user) await audit(user, { action: "admin.login", targetType: "admin", targetId: user.id });
  redirect("/admin");
}

export async function signOutAdmin() {
  const admin = await getAdmin();
  if (admin) await audit(admin, { action: "admin.logout", targetType: "admin", targetId: admin.id });
  await clearAdminCookie();
  redirect(ADMIN_LOGIN_PATH);
}
