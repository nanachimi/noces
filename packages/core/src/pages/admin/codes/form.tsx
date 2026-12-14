"use client";

import { useActionState } from "react";
import { useAdminT } from "../../../admin/ui/i18n-provider";
import { type CodeFormState, createCode } from "./actions";

const field =
  "min-h-12 w-full rounded-lg border border-text/25 bg-surface px-4 py-2 text-lg text-text focus-visible:outline-2 focus-visible:outline-accent-ink aria-[invalid=true]:border-accent-ink";

/** New collective code: who it is for, the code, the access level, test flag, number of uses. */
export function CodeForm({ levels, minLength }: { levels: { id: string; label: string }[]; minLength: number }) {
  const [state, action, pending] = useActionState<CodeFormState, FormData>(createCode, { error: null, values: {} });
  const t = useAdminT();
  const invalid = (...errors: string[]) => (state.error && errors.includes(state.error) ? { "aria-invalid": true, "aria-describedby": "code-form-error" } : {});
  return (
    <form action={action} className="flex max-w-xl flex-col gap-6" data-testid="code-form" noValidate>
      {state.error ? (
        <p id="code-form-error" role="alert" className="rounded-lg border border-accent-ink/60 bg-background px-4 py-3">
          {t(`codes.error.${state.error}`, { min: minLength })}
        </p>
      ) : null}
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold">{t("codes.form.label")}</span>
        <input name="label" defaultValue={state.values.label} placeholder={t("codes.form.labelPlaceholder")} maxLength={120} className={field} {...invalid("label")} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold">{t("codes.form.code")}</span>
        <span className="text-sm text-muted">{t("codes.codeRules", { min: minLength })}</span>
        <input name="code" defaultValue={state.values.code} autoComplete="off" spellCheck={false} maxLength={64} className={`${field} tracking-[0.2em] uppercase`} {...invalid("length", "duplicate")} />
      </label>
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 font-semibold">{t("codes.form.level")}</legend>
        {levels.map((level, i) => (
          <label key={level.id} className="flex min-h-11 items-center gap-3 rounded-lg border border-border p-3 has-[:checked]:border-text">
            <input type="radio" name="level" value={level.id} defaultChecked={state.values.level ? state.values.level === level.id : i === 0} className="size-4 accent-current" />
            {level.label}
          </label>
        ))}
      </fieldset>
      <label className="flex min-h-11 items-center gap-3">
        <input type="checkbox" name="isTest" className="size-5 accent-current" />
        {t("codes.form.test")}
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="font-semibold">{t("codes.form.maxUses")}</span>
        <input name="maxUses" inputMode="numeric" defaultValue={state.values.maxUses} className={`${field} max-w-40`} {...invalid("uses")} />
      </label>
      <div>
        <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-6 text-xs font-semibold tracking-[0.2em] uppercase text-on-primary disabled:opacity-60">
          {t("codes.form.create")}
        </button>
      </div>
    </form>
  );
}
