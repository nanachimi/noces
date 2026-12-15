"use client";

import { type ReactNode, useEffect, useRef } from "react";
import { cx } from "../cx";

/*
 * A modal dialog on the native <dialog>: focus kept inside, Escape closes, the page behind is
 * inert; focus goes back to what opened it (the caller passes `returnFocus`, or the browser does).
 * Controlled: `open` shows it, `onClose` is called however it closes (Escape, a <form method="dialog">
 * button, `open` set to false).
 */

export type DialogTone = "surface" | "primary";
export type DialogSize = "md" | "full";

const TONES: Record<DialogTone, string> = {
  surface: "bg-surface text-text backdrop:bg-text/60",
  primary: "bg-primary text-on-primary backdrop:bg-primary",
};
const SIZES: Record<DialogSize, string> = {
  md: "m-auto w-[min(32rem,calc(100vw-2rem))] rounded-card p-6",
  full: "m-auto h-dvh max-h-none w-screen max-w-none p-0",
};

type DialogProps = {
  open: boolean;
  onClose: () => void;
  /** Name of the dialog for screen readers, when it has no visible title (`aria-labelledby` otherwise). */
  label?: string;
  labelledBy?: string;
  tone?: DialogTone;
  size?: DialogSize;
  className?: string;
  children: ReactNode;
};

export function Dialog({ open, onClose, label, labelledBy, tone = "surface", size = "md", className, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);
  return (
    <dialog ref={ref} aria-label={label} aria-labelledby={labelledBy} onClose={onClose} className={cx(TONES[tone], SIZES[size], className)}>
      {open ? children : null}
    </dialog>
  );
}
