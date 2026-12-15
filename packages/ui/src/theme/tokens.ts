/*
 * The design tokens of Noces, as data: colours, font stacks, shapes and spacings a theme chooses
 * from. Components use them only through the Tailwind utilities of theme.css (`bg-primary`,
 * `font-display`, `rounded-card`, `py-section`…); a theme sets their values on <html>.
 */

/** Colours, each with its role. Text pairs are checked against WCAG AA (contrast.ts, `themeIssues`). */
export const COLOR_TOKENS = ["primary", "onPrimary", "background", "surface", "text", "muted", "accent", "accentInk", "border"] as const;
export type ColorToken = (typeof COLOR_TOKENS)[number];
export type ThemeColors = Record<ColorToken, string>;

/**
 * Font stacks installed on phones and computers: no web font is downloaded, so no request leaves
 * for a font service and nothing changes on the privacy page.
 */
export const FONT_STACKS = {
  "classic-serif": 'Georgia, "Times New Roman", serif',
  "elegant-serif": '"Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  didone: 'Didot, "Bodoni 72", "Bodoni MT", "Hoefler Text", Georgia, serif',
  humanist: 'Optima, Candara, "Noto Sans", "Segoe UI", sans-serif',
  "modern-sans": 'system-ui, -apple-system, "Segoe UI", Roboto, "Helvetica Neue", sans-serif',
  rounded: 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", system-ui, sans-serif',
} as const;
export type FontId = keyof typeof FONT_STACKS;
export const FONT_IDS = Object.keys(FONT_STACKS) as FontId[];

/** Corners of cards, buttons and badges, and fields. */
export const SHAPES = {
  pill: { card: "1rem", control: "9999px", field: "0.5rem" },
  soft: { card: "0.75rem", control: "0.5rem", field: "0.5rem" },
  square: { card: "0", control: "0", field: "0" },
} as const;
export type ShapeId = keyof typeof SHAPES;
export const SHAPE_IDS = Object.keys(SHAPES) as ShapeId[];

/** Room around the sections of a page. Touch targets keep their 44 px whatever the choice. */
export const SPACINGS = {
  airy: { section: "4rem", gap: "2.5rem" },
  compact: { section: "2.5rem", gap: "1.5rem" },
} as const;
export type SpacingId = keyof typeof SPACINGS;
export const SPACING_IDS = Object.keys(SPACINGS) as SpacingId[];
