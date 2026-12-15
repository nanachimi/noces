"use client";

import { Button, Checkbox, ChoiceGroup, type ControlProps, Field, Input, Notice } from "@noces/ui";
import { useActionState } from "react";
import { useAdminT } from "../../../admin/ui/i18n-provider";
import { type CodeFormState, createCode } from "./actions";

/** New collective code: who it is for, the code, the access level, test flag, number of uses. */
export function CodeForm({ levels, minLength }: { levels: { id: string; label: string }[]; minLength: number }) {
  const [state, action, pending] = useActionState<CodeFormState, FormData>(createCode, { error: null, values: {} });
  const t = useAdminT();
  // The error is said once, at the top; the fields it concerns point to it.
  const checked = (control: ControlProps, ...errors: string[]): ControlProps =>
    state.error && errors.includes(state.error) ? { ...control, "aria-invalid": true, "aria-describedby": [control["aria-describedby"], "code-form-error"].filter(Boolean).join(" ") } : control;
  return (
    <form action={action} className="flex max-w-xl flex-col gap-6" data-testid="code-form" noValidate>
      {state.error ? (
        <Notice id="code-form-error" tone="warning">
          {t(`codes.error.${state.error}`, { min: minLength })}
        </Notice>
      ) : null}
      <Field label={t("codes.form.label")}>
        {(control) => <Input {...checked(control, "label")} name="label" defaultValue={state.values.label} placeholder={t("codes.form.labelPlaceholder")} maxLength={120} />}
      </Field>
      <Field label={t("codes.form.code")} hint={t("codes.codeRules", { min: minLength })}>
        {(control) => (
          <Input {...checked(control, "length", "duplicate")} name="code" defaultValue={state.values.code} autoComplete="off" spellCheck={false} maxLength={64} className="tracking-[0.2em] uppercase" />
        )}
      </Field>
      <ChoiceGroup legend={t("codes.form.level")} className="[&>div]:flex-col [&>div]:gap-2">
        {levels.map((level, i) => (
          <label key={level.id} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-field border border-border p-3 has-[:checked]:border-text">
            <input type="radio" name="level" value={level.id} defaultChecked={state.values.level ? state.values.level === level.id : i === 0} className="size-5 accent-primary" />
            {level.label}
          </label>
        ))}
      </ChoiceGroup>
      <Checkbox name="isTest" label={t("codes.form.test")} />
      <Field label={t("codes.form.maxUses")}>{(control) => <Input {...checked(control, "uses")} name="maxUses" inputMode="numeric" defaultValue={state.values.maxUses} className="max-w-40" />}</Field>
      <div>
        <Button type="submit" disabled={pending} caps>
          {t("codes.form.create")}
        </Button>
      </div>
    </form>
  );
}
