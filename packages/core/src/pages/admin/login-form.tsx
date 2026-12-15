"use client";

import { Button, Field, Input, Notice } from "@noces/ui";
import { useActionState } from "react";
import { useAdminT } from "../../admin/ui/i18n-provider";
import { type LoginState, signIn } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, { error: null, email: "" });
  const t = useAdminT();
  return (
    <form action={action} className="flex flex-col gap-5" data-testid="admin-login">
      <Field label={t("login.email")}>{(control) => <Input {...control} name="email" type="email" autoComplete="username" required defaultValue={state.email} />}</Field>
      <Field label={t("login.password")}>{(control) => <Input {...control} name="password" type="password" autoComplete="current-password" required />}</Field>
      {state.error ? <Notice tone="warning">{t(state.error === "invalid" ? "login.invalid" : "login.rateLimited")}</Notice> : null}
      <Button type="submit" disabled={pending} caps>
        {pending ? t("login.submitting") : t("login.submit")}
      </Button>
    </form>
  );
}
