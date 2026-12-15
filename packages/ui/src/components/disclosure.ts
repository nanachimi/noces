"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";

/**
 * A button that shows and hides a panel (menus): `aria-expanded` and `aria-controls` on the
 * button, Escape closes and gives focus back to the button, and, with `closeOnOutside`, a click
 * elsewhere closes. Not a dialog: the page stays usable.
 */
export function useDisclosure({ closeOnOutside = false }: { closeOnOutside?: boolean } = {}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const close = useCallback(() => setOpen(false), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    };
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    if (closeOnOutside) document.addEventListener("pointerdown", onPointer);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onPointer);
    };
  }, [open, closeOnOutside]);

  return {
    open,
    setOpen,
    close,
    rootRef,
    buttonProps: { ref: buttonRef, type: "button" as const, "aria-expanded": open, "aria-controls": panelId, onClick: () => setOpen((value) => !value) },
    panelProps: { id: panelId, hidden: !open },
  };
}
