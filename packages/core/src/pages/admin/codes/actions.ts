"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { changeCollectiveCodeValue, type CodeError, createCollectiveCode, revealCollectiveCode } from "../../../admin/codes";
import { audit, requireAdmin } from "../../../admin/server";
import { currentSite, weddingDb } from "../../../next/session";
import { accessCodes } from "../../../db/schema";

export type CodeFormState = { error: CodeError | null; values: Record<string, string> };

const UUID = /^[0-9a-f-]{36}$/i;

async function codeOf(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/codes");
  const [code] = await weddingDb((db) => db.select().from(accessCodes).where(eq(accessCodes.id, id)));
  if (!code || code.kind !== "collective") redirect("/admin/codes");
  return code;
}

const done = (id: string, query: string) => {
  revalidatePath("/admin", "layout");
  redirect(`/admin/codes/${id}?${query}`);
};

export async function createCode(_previous: CodeFormState, form: FormData): Promise<CodeFormState> {
  const admin = await requireAdmin();
  const values = Object.fromEntries(["label", "code", "level", "maxUses"].map((key) => [key, String(form.get(key) ?? "")]));
  const rawUses = values.maxUses?.trim() ?? "";
  const maxUses = rawUses === "" ? null : /^\d+$/.test(rawUses) ? Number(rawUses) : Number.NaN;
  const levels = (await currentSite()).wedding.accessLevels.map((l) => l.id);
  const input = { label: values.label ?? "", code: values.code ?? "", level: values.level ?? "", isTest: form.get("isTest") === "on", maxUses: Number.isNaN(maxUses) ? -1 : maxUses };
  const result = await weddingDb((db) => createCollectiveCode(db, input, levels));
  if (!result.ok) return { error: result.error, values };
  await audit(admin, { action: "code.create", targetType: "code", targetId: result.id, params: { label: values.label!.trim() } });
  done(result.id, "notice=created");
  return { error: null, values };
}

export async function renameCode(form: FormData) {
  const admin = await requireAdmin();
  const code = await codeOf(form);
  const label = String(form.get("label") ?? "").trim().slice(0, 120);
  if (!label) done(code.id, "error=label");
  await weddingDb((db) => db.update(accessCodes).set({ label }).where(eq(accessCodes.id, code.id)));
  await audit(admin, { action: "code.rename", targetType: "code", targetId: code.id, params: { from: code.label, label } });
  done(code.id, "notice=renamed");
}

export async function changeCode(form: FormData) {
  const admin = await requireAdmin();
  const code = await codeOf(form);
  const value = String(form.get("code") ?? "").slice(0, 200);
  const result = await weddingDb((db) => changeCollectiveCodeValue(db, code.id, value));
  if (!result.ok) done(code.id, `error=${result.error}`);
  else if (!result.changed) done(code.id, "notice=unchanged");
  else {
    await audit(admin, { action: "code.change", targetType: "code", targetId: code.id, params: { label: code.label } });
    done(code.id, "notice=changed");
  }
}

export async function revealCode(form: FormData) {
  const admin = await requireAdmin();
  const code = await codeOf(form);
  const value = String(form.get("code") ?? "").slice(0, 200);
  if (!(await weddingDb((db) => revealCollectiveCode(db, code.id, value)))) done(code.id, "error=different");
  await audit(admin, { action: "code.reveal", targetType: "code", targetId: code.id, params: { label: code.label } });
  done(code.id, "notice=revealed");
}

export async function toggleCode(form: FormData) {
  const admin = await requireAdmin();
  const code = await codeOf(form);
  await weddingDb((db) => db.update(accessCodes).set({ active: !code.active }).where(eq(accessCodes.id, code.id)));
  await audit(admin, { action: code.active ? "code.disable" : "code.enable", targetType: "code", targetId: code.id, params: { label: code.label } });
  done(code.id, code.active ? "notice=disabled" : "notice=enabled");
}

export async function toggleTest(form: FormData) {
  const admin = await requireAdmin();
  const code = await codeOf(form);
  await weddingDb((db) => db.update(accessCodes).set({ isTest: !code.isTest }).where(eq(accessCodes.id, code.id)));
  await audit(admin, { action: code.isTest ? "code.askName" : "code.test", targetType: "code", targetId: code.id, params: { label: code.label } });
  done(code.id, code.isTest ? "notice=askName" : "notice=test");
}
