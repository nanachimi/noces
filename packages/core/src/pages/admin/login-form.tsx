"use client";

import { useActionState } from "react";
import { useAdminT } from "../../admin/ui/i18n-provider";
import { type LoginState, signIn } from "./actions";

const input = "min-h-12 rounded-lg border border-text/25 bg-surface px-4 text-lg focus-visible:outline-2 focus-visible:outline-accent-ink";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signIn, { error: null, email: "" });
  const t = useAdminT();
  return (
    <form action={action} className="flex flex-col gap-5" data-testid="admin-login">
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold tracking-[0.2em] uppercase">{t("login.email")}</span>
        <input name="email" type="email" autoComplete="username" required defaultValue={state.email} className={input} />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold tracking-[0.2em] uppercase">{t("login.password")}</span>
        <input name="password" type="password" autoComplete="current-password" required className={input} />
      </label>
      {state.error ? (
        <p role="alert" className="rounded-lg border border-accent-ink/60 bg-background px-4 py-3">
          {t(state.error === "invalid" ? "login.invalid" : "login.rateLimited")}
        </p>
      ) : null}
      <button type="submit" disabled={pending} className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-7 text-xs font-semibold tracking-[0.2em] uppercase text-on-primary disabled:opacity-70">
        {pending ? t("login.submitting") : t("login.submit")}
      </button>
    </form>
  );
}
