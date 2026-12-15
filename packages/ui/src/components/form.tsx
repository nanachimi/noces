import { type ComponentProps, type ReactNode, useId } from "react";
import { cx } from "../cx";

/*
 * Form controls. A `Field` gives its control a label, an optional hint and error, and wires them
 * (id, aria-describedby, aria-invalid) through a render function, so it works in server and
 * client components alike:
 *   <Field label="E-mail" error={…}>{(control) => <Input {...control} name="email" />}</Field>
 * Borders use the muted colour (3:1 at least against the surface); an invalid control gets a
 * thicker border in the accent ink, never a colour alone: the error text says what is wrong.
 */

export type ControlTone = "default" | "onPrimary";

const CONTROLS: Record<ControlTone, string> = {
  default:
    "min-h-12 w-full rounded-field border border-muted bg-surface px-4 py-2 text-lg text-text focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-ink aria-[invalid=true]:border-2 aria-[invalid=true]:border-accent-ink",
  // On the primary colour (access screen): a line under the text, thicker when focused.
  onPrimary:
    "min-h-12 w-full border-0 border-b border-accent bg-transparent p-2.5 text-center text-xl text-on-primary placeholder:text-on-primary/70 focus-visible:border-b-2 focus-visible:outline-none aria-[invalid=true]:border-b-2",
};

export function controlClass(tone: ControlTone = "default", className?: string) {
  return cx(CONTROLS[tone], className);
}

export function Input({ tone, className, ...props }: ComponentProps<"input"> & { tone?: ControlTone }) {
  return <input {...props} className={controlClass(tone, className)} />;
}

export function Select({ tone, className, ...props }: ComponentProps<"select"> & { tone?: ControlTone }) {
  return <select {...props} className={controlClass(tone, className)} />;
}

export function Textarea({ tone, className, ...props }: ComponentProps<"textarea"> & { tone?: ControlTone }) {
  return <textarea {...props} className={controlClass(tone, cx("min-h-28", className))} />;
}

/** What a `Field` hands to its control. */
export type ControlProps = { id: string; "aria-describedby"?: string; "aria-invalid"?: true };

type FieldProps = {
  label: ReactNode;
  /** Shown under the label, read with the control. */
  hint?: ReactNode;
  /** Shown under the control, read with it; marks the control invalid. */
  error?: ReactNode;
  /** The label is read but not shown (a single field whose purpose is obvious). */
  labelHidden?: boolean;
  tone?: ControlTone;
  id?: string;
  className?: string;
  children: (control: ControlProps) => ReactNode;
};

export function Field({ label, hint, error, labelHidden = false, tone = "default", id, className, children }: FieldProps) {
  const auto = useId();
  const controlId = id ?? auto;
  const hintId = `${controlId}-hint`;
  const errorId = `${controlId}-error`;
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(" ");
  return (
    <div className={cx("flex flex-col gap-1.5", className)}>
      <label htmlFor={controlId} className={labelHidden ? "sr-only" : tone === "onPrimary" ? "text-sm tracking-[0.2em] uppercase" : "font-semibold"}>
        {label}
      </label>
      {hint ? (
        <p id={hintId} className={tone === "onPrimary" ? "text-sm" : "text-sm text-muted"}>
          {hint}
        </p>
      ) : null}
      {children({ id: controlId, "aria-describedby": describedBy || undefined, "aria-invalid": error ? true : undefined })}
      {error ? (
        <p id={errorId} className={tone === "onPrimary" ? "text-sm italic" : "text-sm font-semibold text-accent-ink"}>
          {error}
        </p>
      ) : null}
    </div>
  );
}

/** A checkbox with its label on the right, the whole line clickable. */
export function Checkbox({ label, className, ...props }: Omit<ComponentProps<"input">, "type"> & { label: ReactNode }) {
  return (
    <label className={cx("flex min-h-11 cursor-pointer items-center gap-3", className)}>
      <input {...props} type="checkbox" className="size-5 shrink-0 accent-primary" />
      <span>{label}</span>
    </label>
  );
}

/** A group of choices with its question (`legend`): radios or checkboxes made with `Choice`. */
export function ChoiceGroup({ legend, className, children, ...props }: ComponentProps<"fieldset"> & { legend: ReactNode }) {
  return (
    <fieldset {...props} className={cx("flex flex-col gap-2", className)}>
      <legend className="mb-2 font-semibold">{legend}</legend>
      <div className="flex flex-wrap gap-3">{children}</div>
    </fieldset>
  );
}

const CHOICE =
  "flex min-h-12 min-w-24 cursor-pointer items-center justify-center gap-2 rounded-control border border-muted bg-surface px-5 text-base text-text has-[:checked]:border-primary has-[:checked]:bg-primary has-[:checked]:text-on-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-ink";

/** One answer of a `ChoiceGroup`, as a large button (the radio itself is visually hidden). */
export function Choice({ label, type = "radio", className, ...props }: Omit<ComponentProps<"input">, "type"> & { label: ReactNode; type?: "radio" | "checkbox" }) {
  return (
    <label className={cx(CHOICE, className)}>
      <input {...props} type={type} className="sr-only" />
      {label}
    </label>
  );
}
