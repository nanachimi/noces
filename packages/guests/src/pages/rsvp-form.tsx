"use client";

import { Button, cardClass, Choice, ChoiceGroup, Field, Heading, Input, Text } from "@noces/ui";
import { useTranslations } from "next-intl";
import { type FormEvent, startTransition, useActionState, useEffect, useId, useRef, useState } from "react";
import { RSVP_LIMITS } from "../rsvp/model";
import { type RsvpFormState, submitRsvp } from "./rsvp-actions";

export type RsvpFormRow = { id: string; firstName: string; lastName: string; isChild: boolean; attending: Record<string, "yes" | "no" | ""> };
type Row = RsvpFormRow & { key: string };
export type RsvpFormCelebration = { id: string; title: string; legend: string };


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
      <fieldset key={row.key} className={cardClass({}, "flex flex-col gap-5")} data-testid="rsvp-person">
        <legend className="px-2 font-display text-2xl text-text">{label}</legend>
        <input type="hidden" name={`p.${index}.id`} value={row.id} />
        {child ? <input type="hidden" name={`p.${index}.child`} value="1" /> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t("firstName")}>
            {(control) => (
              <Input
                {...control}
                {...invalid(`people.${index}.firstName`)}
                name={`p.${index}.firstName`}
                value={row.firstName}
                onChange={(e) => update(index, { firstName: e.target.value })}
                maxLength={RSVP_LIMITS.name}
                autoComplete="off"
              />
            )}
          </Field>
          <Field label={t("lastNameOptional")}>
            {(control) => (
              <Input
                {...control}
                {...invalid(`people.${index}.lastName`)}
                name={`p.${index}.lastName`}
                value={row.lastName}
                onChange={(e) => update(index, { lastName: e.target.value })}
                maxLength={RSVP_LIMITS.name}
                autoComplete="off"
              />
            )}
          </Field>
        </div>
        {celebrations.map((c) => (
          <ChoiceGroup key={c.id} legend={c.legend} {...invalid(`people.${index}.${c.id}`)}>
            {(["yes", "no"] as const).map((value) => (
              <Choice
                key={value}
                label={t(value)}
                name={`p.${index}.at.${c.id}`}
                value={value}
                checked={row.attending[c.id] === value}
                onChange={() => update(index, { attending: { ...row.attending, [c.id]: value } })}
              />
            ))}
          </ChoiceGroup>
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
              className="inline-flex min-h-11 items-center text-base text-muted underline underline-offset-4 hover:text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink"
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
        <div ref={alert} tabIndex={-1} role="alert" className={cardClass({}, "border-2 border-accent-ink outline-none")} data-testid="rsvp-errors">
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
        <Heading id={`${errorsId}-adults`}>{t("peopleTitle")}</Heading>
        <Text tone="muted">{t("peopleHint")}</Text>
        {adults.map((row, i) => person(row, i))}
      </section>

      {childrenMax > 0 ? (
        <section className="flex flex-col gap-4" aria-labelledby={`${errorsId}-kids`}>
          <Heading id={`${errorsId}-kids`}>{t("childrenTitle")}</Heading>
          <Text tone="muted">{t("childrenHint", { n: childrenMax })}</Text>
          {kids.map((row, j) => person(row, adults.length + j))}
          {kids.length < childrenMax ? (
            <div>
              <Button
                ref={addButton}
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setKids((list) => [...list, withKey({ id: "", firstName: "", lastName: "", isChild: true, attending: {} })])}
              >
                {t("addChild")}
              </Button>
            </div>
          ) : null}
        </section>
      ) : null}

      <div>
        <Button type="submit" size="lg" disabled={pending} className="disabled:cursor-wait">
          {pending ? t("sending") : t("submit")}
        </Button>
      </div>
    </form>
  );
}
