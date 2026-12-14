"use client";

import { useTranslations } from "next-intl";
import { type FormEvent, startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { RSVP_LIMITS } from "../rsvp/model";
import { type RsvpFormState, submitRsvp } from "./rsvp-actions";

export type RsvpFormRow = { id: string; firstName: string; lastName: string; isChild: boolean; attending: Record<string, "yes" | "no" | ""> };
type Row = RsvpFormRow & { key: string };
export type RsvpFormCelebration = { id: string; title: string; legend: string };

const field =
  "min-h-12 w-full rounded-lg border border-text/25 bg-surface px-4 py-2 text-lg text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink aria-[invalid=true]:border-accent-ink aria-[invalid=true]:border-2";
const choice =
  "flex min-h-12 min-w-24 cursor-pointer items-center justify-center gap-2 rounded-full border border-text/30 bg-surface px-5 text-base text-text has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-on-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-ink";

let next = 0;
const withKey = (row: RsvpFormRow): Row => ({ ...row, key: `row-${next++}` });

/**
 * The answer form: one block per person (names, then "yes" or "no" for every celebration asked),
 * adults first, then children (added and removed up to the number invited). Sent with the
 * server's rules; its errors are listed at the top, focused, and marked on the fields.
 */
export function RsvpForm({
  locale,
  celebrations,
  adults: initialAdults,
  kids: initialKids,
  adultsMax,
  childrenMax,
}: {
  locale: string;
  celebrations: RsvpFormCelebration[];
  adults: RsvpFormRow[];
  kids: RsvpFormRow[];
  adultsMax: number;
  childrenMax: number;
}) {
  const t = useTranslations("guests.rsvp");
  const [adults, setAdults] = useState(() => initialAdults.map(withKey));
  const [kids, setKids] = useState(() => initialKids.map(withKey));
  const [state, dispatch, pending] = useActionState<RsvpFormState, FormData>(submitRsvp, { errors: null });
  const alert = useRef<HTMLDivElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const errorsId = useId();
  const rows = [...adults, ...kids];
  const errors = state.errors ?? {};

  useEffect(() => {
    if (state.errors) alert.current?.focus();
  }, [state]);

  const who = (row: Row, index: number) => {
    const name = `${row.firstName} ${row.lastName}`.trim();
    if (name) return name;
    return row.isChild ? t("child", { n: index - adults.length + 1 }) : t("person", { n: index + 1 });
  };
  const update = (index: number, change: Partial<RsvpFormRow>) => {
    if (index < adults.length) setAdults((list) => list.map((row, i) => (i === index ? { ...row, ...change } : row)));
    else setKids((list) => list.map((row, i) => (i === index - adults.length ? { ...row, ...change } : row)));
  };
  const messages = Object.entries(errors).map(([path, code]) => {
    const [, rowIndex, key] = /^people\.(\d+)\.(.+)$/.exec(path) ?? [];
    const row = rowIndex === undefined ? undefined : rows[Number(rowIndex)];
    if (!row || key === undefined) return { path, text: t(`errors.${code}`, { n: code === "tooManyChildren" ? childrenMax : adultsMax }) };
    const celebration = celebrations.find((c) => c.id === key);
    return { path, text: t(`errors.${code}`, { who: who(row, Number(rowIndex)), celebration: celebration?.title ?? "" }) };
  });
  const invalid = (path: string) => (errors[path] ? { "aria-invalid": true as const, "aria-describedby": `${errorsId}-${path}` } : {});

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => dispatch(data));
  };

  const person = (row: Row, index: number) => {
    const child = row.isChild;
    const label = who(row, index);
    return (
      <fieldset key={row.key} className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6" data-testid="rsvp-person">
        <legend className="px-2 font-display text-2xl text-text">{label}</legend>
        <input type="hidden" name={`p.${index}.id`} value={row.id} />
        {child ? <input type="hidden" name={`p.${index}.child`} value="1" /> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">{t("firstName")}</span>
            <input
              name={`p.${index}.firstName`}
              value={row.firstName}
              onChange={(e) => update(index, { firstName: e.target.value })}
              maxLength={RSVP_LIMITS.name}
              autoComplete="off"
              className={field}
              {...invalid(`people.${index}.firstName`)}
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="font-semibold">{t("lastNameOptional")}</span>
            <input
              name={`p.${index}.lastName`}
              value={row.lastName}
              onChange={(e) => update(index, { lastName: e.target.value })}
              maxLength={RSVP_LIMITS.name}
              autoComplete="off"
              className={field}
              {...invalid(`people.${index}.lastName`)}
            />
          </label>
        </div>
        {celebrations.map((c) => (
          <fieldset key={c.id} className="flex flex-col gap-2" {...invalid(`people.${index}.${c.id}`)}>
            <legend className="mb-2 text-base font-semibold text-text">{c.legend}</legend>
            <div className="flex flex-wrap gap-3">
              {(["yes", "no"] as const).map((value) => (
                <label key={value} className={choice}>
                  <input
                    type="radio"
                    name={`p.${index}.at.${c.id}`}
                    value={value}
                    checked={row.attending[c.id] === value}
                    onChange={() => update(index, { attending: { ...row.attending, [c.id]: value } })}
                    className="sr-only"
                  />
                  {t(value)}
                </label>
              ))}
            </div>
          </fieldset>
        ))}
        {child && !row.id ? (
          <div>
            <button
              type="button"
              onClick={() => {
                setKids((list) => list.filter((k) => k.key !== row.key));
                // The button may only appear after the removal.
                setTimeout(() => addButton.current?.focus(), 0);
              }}
              className="inline-flex min-h-11 items-center text-base text-muted underline underline-offset-4 hover:text-text"
            >
              {t("removeChild", { name: label })}
            </button>
          </div>
        ) : null}
      </fieldset>
    );
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-8" data-testid="rsvp-form">
      <input type="hidden" name="locale" value={locale} />
      {messages.length > 0 ? (
        <div ref={alert} tabIndex={-1} role="alert" className="rounded-2xl border-2 border-accent-ink bg-surface p-5 outline-none" data-testid="rsvp-errors">
          <p className="font-semibold text-text">{t("errorsTitle")}</p>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5">
            {messages.map((m) => (
              <li key={m.path} id={`${errorsId}-${m.path}`}>
                {m.text}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <section className="flex flex-col gap-4" aria-labelledby={`${errorsId}-adults`}>
        <h2 id={`${errorsId}-adults`} className="font-display text-3xl text-text">
          {t("peopleTitle")}
        </h2>
        <p className="text-muted">{t("peopleHint")}</p>
        {adults.map((row, i) => person(row, i))}
      </section>

      {childrenMax > 0 ? (
        <section className="flex flex-col gap-4" aria-labelledby={`${errorsId}-kids`}>
          <h2 id={`${errorsId}-kids`} className="font-display text-3xl text-text">
            {t("childrenTitle")}
          </h2>
          <p className="text-muted">{t("childrenHint", { n: childrenMax })}</p>
          {kids.map((row, j) => person(row, adults.length + j))}
          {kids.length < childrenMax ? (
            <div>
              <button
                ref={addButton}
                type="button"
                onClick={() => setKids((list) => [...list, withKey({ id: "", firstName: "", lastName: "", isChild: true, attending: {} })])}
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-primary px-5 text-sm font-semibold text-text transition-colors hover:bg-primary hover:text-on-primary motion-reduce:transition-none"
              >
                {t("addChild")}
              </button>
            </div>
          ) : null}
        </section>
      ) : null}

      <div>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-8 text-base font-semibold text-on-primary transition-opacity hover:opacity-90 disabled:cursor-wait disabled:opacity-70 motion-reduce:transition-none"
        >
          {pending ? t("sending") : t("submit")}
        </button>
      </div>
    </form>
  );
}
