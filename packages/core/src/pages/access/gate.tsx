"use client";

import { Button, Field, Input } from "@noces/ui";
import { useTranslations } from "next-intl";
import { useActionState, useEffect, useId, useRef, useSyncExternalStore } from "react";
import { type AccessFormState, verifyCode } from "./actions";

const noopSubscribe = () => () => {};
/** `?next=`, read in the browser so the page stays static; checked again on the server. */
const nextFromUrl = () => new URLSearchParams(window.location.search).get("next") ?? "";


/**
 * The code form, then the name form (collective codes that are not test codes). Works without
 * JavaScript (Server Action); focus returns to the field after a failure.
 */
export function Gate({ locale }: { locale: string }) {
  const t = useTranslations("core.access");
  const next = useSyncExternalStore(noopSubscribe, nextFromUrl, () => "");
  const [state, formAction, pending] = useActionState<AccessFormState, FormData>(verifyCode, {});
  const codeRef = useRef<HTMLInputElement>(null);
  const firstNameRef = useRef<HTMLInputElement>(null);
  const codeId = useId();
  const errorId = useId();
  const askName = state.step === "name";

  useEffect(() => {
    if (askName) firstNameRef.current?.focus();
    else if (state.error) codeRef.current?.focus();
  }, [askName, state]);

  const hidden = (
    <>
      <input type="hidden" name="locale" value={locale} />
      {next ? <input type="hidden" name="next" value={next} /> : null}
    </>
  );
  const message = state.nameMissing ? t("name.missing") : state.error ? t(`errors.${state.error}`) : null;

  return askName ? (
    <form key={`name-${state.attempt}`} action={formAction} noValidate data-testid="gate-name">
      <input type="hidden" name="step" value="name" />
      {hidden}
      <p className="mb-5 text-lg">{t("name.intro")}</p>
      <div className="flex flex-col gap-4 text-left">
        {(["firstName", "lastName"] as const).map((name) => (
          <Field key={name} tone="onPrimary" label={t(`name.${name}`)}>
            {(control) => (
              <Input
                {...control}
                tone="onPrimary"
                ref={name === "firstName" ? firstNameRef : undefined}
                name={name}
                autoComplete={name === "firstName" ? "given-name" : "family-name"}
                maxLength={60}
                required
                defaultValue={state[name]}
                aria-invalid={state.nameMissing || undefined}
                aria-describedby={message ? errorId : undefined}
              />
            )}
          </Field>
        ))}
      </div>
      <Button type="submit" variant="framed" size="lg" disabled={pending} className="mt-7 disabled:cursor-wait">
        {pending ? t("submitting") : t("submit")}
      </Button>
      <p id={errorId} role="alert" className="mt-4 min-h-6 text-on-primary italic">
        {message}
      </p>
    </form>
  ) : (
    <form action={formAction} noValidate data-testid="gate-code">
      {hidden}
      <label htmlFor={codeId} className="sr-only">
        {t("codeLabel")}
      </label>
      <Input
        tone="onPrimary"
        ref={codeRef}
        id={codeId}
        name="code"
        type="text"
        required
        autoComplete="off"
        autoCapitalize="characters"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="go"
        maxLength={64}
        placeholder={t("placeholder")}
        aria-invalid={state.error ? true : undefined}
        aria-describedby={state.error ? errorId : undefined}
        className="tracking-[0.3em] uppercase placeholder:text-base placeholder:tracking-[0.2em]"
      />
      <Button type="submit" variant="framed" size="lg" disabled={pending} className="mt-7 disabled:cursor-wait">
        {pending ? t("submitting") : t("submit")}
      </Button>
      <p id={errorId} role="alert" className="mt-4 min-h-6 text-on-primary italic">
        {message}
      </p>
    </form>
  );
}
