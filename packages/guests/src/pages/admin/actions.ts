"use server";

import { audit, requireAdmin } from "@noces/core/admin/server";
import { weddingDb } from "@noces/core/server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { type InvitationErrors, parseInvitationForm } from "../../invitations/form";
import { createInvitation, deleteInvitation, getInvitation, markSent, regenerateLink, updateInvitation } from "../../invitations/store";
import { guestsSite, invitationOptions } from "../../server";

export type InvitationFormState = { errors: InvitationErrors; error: string | null; values: Record<string, string> };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FIELDS = ["name", "level", "locale", "adultNames", "adults", "childNames", "children", "email", "phone", "notes"];
const valuesOf = (form: FormData) => Object.fromEntries(FIELDS.map((key) => [key, String(form.get(key) ?? "")]));

async function invitationOf(form: FormData) {
  const id = String(form.get("id") ?? "");
  if (!UUID.test(id)) redirect("/admin/invitations");
  await guestsSite();
  const row = await weddingDb((db) => getInvitation(db, id));
  if (!row) redirect("/admin/invitations");
  return row;
}

const done = (path: string) => {
  revalidatePath("/admin", "layout");
  redirect(path);
};

export async function createInvitationAction(_previous: InvitationFormState, form: FormData): Promise<InvitationFormState> {
  const admin = await requireAdmin();
  const values = valuesOf(form);
  const parsed = parseInvitationForm(form, invitationOptions((await guestsSite()).wedding));
  if (!parsed.ok) return { errors: parsed.errors, error: null, values };
  const data = parsed.data;
  const { householdId } = await weddingDb((db) => createInvitation(db, data));
  await audit(admin, { action: "invitation.create", targetType: "household", targetId: householdId, params: { name: parsed.data.name } });
  done(`/admin/invitations/${householdId}?notice=created`);
  return { errors: {}, error: null, values };
}

export async function updateInvitationAction(_previous: InvitationFormState, form: FormData): Promise<InvitationFormState> {
  const admin = await requireAdmin();
  const row = await invitationOf(form);
  const values = valuesOf(form);
  const parsed = parseInvitationForm(form, invitationOptions((await guestsSite()).wedding));
  if (!parsed.ok) return { errors: parsed.errors, error: null, values };
  const data = parsed.data;
  const result = await weddingDb((db) => updateInvitation(db, row.household.id, data));
  if (!result.ok) return { errors: {}, error: result.error, values };
  await audit(admin, { action: "invitation.update", targetType: "household", targetId: row.household.id, params: { name: parsed.data.name } });
  done(`/admin/invitations/${row.household.id}?notice=${result.guestsKept ? "updatedKept" : "updated"}`);
  return { errors: {}, error: null, values };
}

export async function regenerateLinkAction(form: FormData) {
  const admin = await requireAdmin();
  const row = await invitationOf(form);
  await weddingDb((db) => regenerateLink(db, row.household.id));
  await audit(admin, { action: "invitation.link", targetType: "household", targetId: row.household.id, params: { name: row.household.name } });
  done(`/admin/invitations/${row.household.id}?notice=regenerated`);
}

export async function markSentAction(form: FormData) {
  const admin = await requireAdmin();
  const row = await invitationOf(form);
  if (row.link) {
    const codeId = row.link.codeId;
    await weddingDb((db) => markSent(db, codeId));
    await audit(admin, { action: "invitation.sent", targetType: "household", targetId: row.household.id, params: { name: row.household.name } });
  }
  done(`/admin/invitations/${row.household.id}?notice=sent`);
}

export async function deleteInvitationAction(form: FormData) {
  const admin = await requireAdmin();
  const row = await invitationOf(form);
  if (form.get("confirm") !== "on") done(`/admin/invitations/${row.household.id}?notice=confirm`);
  await weddingDb((db) => deleteInvitation(db, row.household.id));
  await audit(admin, { action: "invitation.delete", targetType: "household", targetId: row.household.id, params: { name: row.household.name } });
  done("/admin/invitations?notice=deleted");
}
