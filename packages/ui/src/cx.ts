import { extendTailwindMerge } from "tailwind-merge";

/*
 * Class names of a component, then the caller's: a later class wins over an earlier one of the
 * same kind (`cx("bg-primary px-6", "bg-accent")` → "px-6 bg-accent"), so every component can be
 * restyled from outside without `!important`. The theme's own token names are registered.
 */
const merge = extendTailwindMerge({
  extend: {
    theme: {
      color: ["primary", "on-primary", "background", "surface", "text", "muted", "accent", "accent-ink", "border"],
      font: ["display", "body"],
      radius: ["card", "control", "field"],
      spacing: ["section", "gap"],
    },
  },
});

export type ClassValue = string | false | null | undefined;

export function cx(...classes: ClassValue[]) {
  return merge(classes.filter(Boolean).join(" "));
}
