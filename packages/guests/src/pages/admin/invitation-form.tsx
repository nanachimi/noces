"use client";

import { field, primaryButton, useAdminT } from "@noces/core/admin/ui";
import { useActionState, useId } from "react";
import { createInvitationAction, type InvitationFormState, updateInvitationAction } from "./actions";

type Option = { id: string; label: string };

/**
 * New or edited invitation: who it is for, access level, language, adults and children (names
 * known or not), contacts, notes. Checked on the server; the errors come back next to their field.
 */
export function InvitationForm({
  id,
  initial,
  levels,
  locales,
  maxPeople,
  answered = false,
}: {
  /** Absent: a new invitation. */
  id?: string;
  initial: Record<string, string>;
  levels: Option[];
  locales: Option[];
  maxPeople: number;
  answered?: boolean;
}) {
  const t = useAdminT();
  const [state, action, pending] = useActionState<InvitationFormState, FormData>(id ? updateInvitationAction : createInvitationAction, { errors: {}, error: null, values: initial });
  const base = useId();
  const values = state.values;
  const error = (key: keyof InvitationFormState["errors"]) => state.errors[key];
  const describe = (key: keyof InvitationFormState["errors"], help?: string) => {
    const ids = [help ? `${base}-${key}-help` : null, error(key) ? `${base}-${key}-error` : null].filter(Boolean).join(" ");
    return { "aria-invalid": error(key) ? true : undefined, "aria-describedby": ids || undefined };
  };
  const message = (key: keyof InvitationFormState["errors"]) =>
    error(key) ? (
      <span id={`${base}-${key}-error`} className="text-base font-semibold text-accent-ink">
        {t(`invitations.error.${error(key)}`, { max: maxPeople })}
      </span>
    ) : null;
  const help = (key: string, text: string) => (
    <span id={`${base}-${key}-help`} className="text-sm text-muted">
      {text}
    </span>
  );

  return (
    <form action={action} className="flex max-w-2xl flex-col gap-6" data-testid="invitation-form" noValidate>
      {id ? <input type="hidden" name="id" value={id} /> : null}
      {state.error ? (
        <p role="alert" className="rounded-lg border border-accent-ink/60 bg-background px-4 py-3">
          {t(`invitations.error.${state.error}`)}
        </p>
      ) : Object.keys(state.errors).length > 0 ? (
        <p role="alert" className="sr-only">
          {Object.values(state.errors)
            .map((key) => t(`invitations.error.${key}`, { max: maxPeople }))
            .join(" ")}
        </p>
      ) : null}

      <label className="flex flex-col gap-1.5">
        <span className="font-semibold">{t("invitations.form.name")}</span>
        {help("name", t("invitations.form.nameHelp"))}
        <input name="name" defaultValue={values.name} maxLength={120} className={field} {...describe("name", "help")} />
        {message("name")}
      </label>

      <fieldset className="flex flex-col gap-2" {...describe("level")}>
        <legend className="mb-1.5 font-semibold">{t("invitations.form.level")}</legend>
        {levels.map((level, i) => (
          <label key={level.id} className="flex min-h-11 items-center gap-3 rounded-lg border border-border p-3 has-[:checked]:border-text">
            <input type="radio" name="level" value={level.id} defaultChecked={values.level ? values.level === level.id : i === 0} className="size-4 accent-current" />
            {level.label}
          </label>
        ))}
        {message("level")}
      </fieldset>

      {locales.length > 1 ? (
        <fieldset className="flex flex-col gap-2" {...describe("locale")}>
          <legend className="mb-1.5 font-semibold">{t("invitations.form.locale")}</legend>
          <div className="flex flex-wrap gap-2">
            {locales.map((locale, i) => (
              <label key={locale.id} className="flex min-h-11 items-center gap-3 rounded-lg border border-border px-4 has-[:checked]:border-text">
                <input type="radio" name="locale" value={locale.id} defaultChecked={values.locale ? values.locale === locale.id : i === 0} className="size-4 accent-current" />
                {locale.label}
              </label>
            ))}
          </div>
          {message("locale")}
        </fieldset>
      ) : (
        <input type="hidden" name="locale" value={locales[0]?.id} />
      )}

      {answered ? <p className="rounded-lg border border-border bg-background px-4 py-3 text-muted">{t("invitations.form.keptAfterAnswer")}</p> : null}

      <div className="grid gap-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("invitations.form.adultNames")}</span>
          {help("adultNames", t("invitations.form.namesHelp"))}
          <textarea name="adultNames" defaultValue={values.adultNames} rows={4} disabled={answered} className={`${field} disabled:opacity-60`} aria-describedby={`${base}-adultNames-help`} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("invitations.form.adults")}</span>
          {help("adults", t("invitations.form.adultsHelp"))}
          <input name="adults" inputMode="numeric" defaultValue={values.adults} className={`${field} max-w-32`} {...describe("adults", "help")} />
          {message("adults")}
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("invitations.form.childNames")}</span>
          <textarea name="childNames" defaultValue={values.childNames} rows={2} disabled={answered} className={`${field} disabled:opacity-60`} aria-describedby={`${base}-adultNames-help`} />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("invitations.form.children")}</span>
          {help("children", t("invitations.form.childrenHelp"))}
          <input name="children" inputMode="numeric" defaultValue={values.children} className={`${field} max-w-32`} {...describe("children", "help")} />
          {message("children")}
        </label>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("invitations.form.email")}</span>
          <input name="email" type="email" defaultValue={values.email} autoComplete="off" className={field} {...describe("email")} />
          {message("email")}
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="font-semibold">{t("invitations.form.phone")}</span>
          {help("phone", t("invitations.form.phoneHelp"))}
          <input name="phone" type="tel" defaultValue={values.phone} autoComplete="off" className={field} {...describe("phone", "help")} />
          {message("phone")}
        </label>
      </div>

      <label className="flex flex-col gap-1.5">
        <span className="font-semibold">{t("invitations.form.notes")}</span>
        <textarea name="notes" defaultValue={values.notes} rows={3} maxLength={1000} className={field} {...describe("notes")} />
        {message("notes")}
      </label>

      <div>
        <button type="submit" disabled={pending} className={primaryButton}>
          {t(id ? "invitations.form.save" : "invitations.form.create")}
        </button>
      </div>
    </form>
  );
}
