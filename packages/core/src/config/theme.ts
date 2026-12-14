import { z } from "zod";
import { contrastRatio } from "./contrast";

/*
 * Colours of a wedding. Components only use these tokens (theme.css); a wedding may override any
 * of them. Every pair used for text is checked against WCAG AA by defineWedding.
 */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "a colour such as #1f2a44");

export const DEFAULT_COLORS = {
  primary: "#1f2a44",
  onPrimary: "#ffffff",
  background: "#fbfaf7",
  surface: "#ffffff",
  text: "#1f2a44",
  muted: "#4a5568",
  accent: "#c9a96e",
  accentInk: "#7a5c2e",
  border: "#e7dfd3",
} as const;

export type ThemeColors = { [K in keyof typeof DEFAULT_COLORS]: string };

export const themeSchema = z
  .object({ colors: z.object(Object.fromEntries(Object.keys(DEFAULT_COLORS).map((key) => [key, hex.optional()])) as Record<keyof ThemeColors, z.ZodOptional<typeof hex>>).default({}) })
  .default({ colors: {} })
  .transform(({ colors }) => ({ colors: { ...DEFAULT_COLORS, ...Object.fromEntries(Object.entries(colors).filter(([, v]) => v)) } as ThemeColors }));

/** Pairs [foreground, background, minimum ratio] used by the components. */
const PAIRS: [keyof ThemeColors, keyof ThemeColors, number][] = [
  ["text", "background", 4.5],
  ["text", "surface", 4.5],
  ["muted", "background", 4.5],
  ["muted", "surface", 4.5],
  ["onPrimary", "primary", 4.5],
  ["accentInk", "background", 4.5],
  ["accentInk", "surface", 4.5],
  // Decorations and large text (monogram, frames) on the primary colour.
  ["accent", "primary", 3],
  // Buttons on the primary colour, hovered or focused (access screen, personal link).
  ["primary", "accent", 4.5],
];

export function themeIssues(colors: ThemeColors): string[] {
  return PAIRS.flatMap(([fg, bg, min]) => {
    const ratio = contrastRatio(colors[fg], colors[bg]);
    return ratio < min ? [`theme.colors: ${fg} on ${bg} has a contrast of ${ratio.toFixed(2)}:1, ${min}:1 at least`] : [];
  });
}

/** CSS custom properties overriding theme.css (set on <html>). */
export function themeStyle(colors: ThemeColors): Record<string, string> {
  const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);
  return Object.fromEntries(Object.entries(colors).map(([key, value]) => [`--color-${kebab(key)}`, value]));
}
