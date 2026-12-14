"use client";

import { useTranslations } from "next-intl";
import { useActionState, useEffect, useId, useRef, useSyncExternalStore } from "react";
import { type AccessFormState, verifyCode } from "./actions";

const noopSubscribe = () => () => {};
/** `?next=`, read in the browser so the page stays static; checked again on the server. */
const nextFromUrl = () => new URLSearchParams(window.location.search).get("next") ?? "";

const input =
  "w-full border-0 border-b border-accent bg-transparent p-2.5 text-center text-xl text-on-primary placeholder:text-on-primary/60 focus-visible:border-b-2 focus-visible:outline-none";
const button =
  "mt-7 min-h-12 border border-accent px-8 text-base tracking-[0.2em] uppercase text-on-primary transition-colors hover:bg-accent hover:text-primary focus-visible:bg-accent focus-visible:text-primary disabled:cursor-wait";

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
          <label key={name} className="flex flex-col gap-1">
            <span className="text-sm tracking-[0.2em] uppercase opacity-85">{t(`name.${name}`)}</span>
            <input
              ref={name === "firstName" ? firstNameRef : undefined}
              name={name}
              autoComplete={name === "firstName" ? "given-name" : "family-name"}
              maxLength={60}
              required
              defaultValue={state[name]}
              aria-invalid={state.nameMissing || undefined}
              aria-describedby={message ? errorId : undefined}
              className={input}
            />
          </label>
        ))}
      </div>
      <button type="submit" disabled={pending} className={button}>
        {pending ? t("submitting") : t("submit")}
      </button>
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
      <input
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
        className={`${input} tracking-[0.3em] uppercase placeholder:text-base placeholder:tracking-[0.2em]`}
      />
      <button type="submit" disabled={pending} className={button}>
        {pending ? t("submitting") : t("submit")}
      </button>
      <p id={errorId} role="alert" className="mt-4 min-h-6 text-on-primary italic">
        {message}
      </p>
    </form>
  );
}
