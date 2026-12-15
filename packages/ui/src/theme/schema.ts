import { z } from "zod";
import { contrastRatio } from "./contrast";
import { DEFAULT_PRESET, PRESET_IDS, PRESETS, type PresetId } from "./presets";
import { COLOR_TOKENS, type ColorToken, FONT_IDS, FONT_STACKS, type FontId, SHAPE_IDS, SHAPES, type ShapeId, SPACING_IDS, SPACINGS, type SpacingId, type ThemeColors } from "./tokens";

/*
 * The theme of a wedding: a preset, then any token changed on top of it (colours, fonts, shape,
 * spacing). Every text/background pair the components use is checked against WCAG AA.
 */

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "a colour such as #1f2a44");
const font = z.enum(FONT_IDS as [FontId, ...FontId[]], { error: `one of ${FONT_IDS.join(", ")}` });

export const themeSchema = z
  .object({
    /** Starting point: classic (default), garden, riviera or minimal. */
    preset: z.enum(PRESET_IDS as [PresetId, ...PresetId[]], { error: `one of ${PRESET_IDS.join(", ")}` }).default(DEFAULT_PRESET),
    colors: z.object(Object.fromEntries(COLOR_TOKENS.map((key) => [key, hex.optional()])) as Record<ColorToken, z.ZodOptional<typeof hex>>).default({}),
    /** Titles (`display`) and running text (`body`). */
    fonts: z.object({ display: font.optional(), body: font.optional() }).default({}),
    shape: z.enum(SHAPE_IDS as [ShapeId, ...ShapeId[]], { error: `one of ${SHAPE_IDS.join(", ")}` }).optional(),
    spacing: z.enum(SPACING_IDS as [SpacingId, ...SpacingId[]], { error: `one of ${SPACING_IDS.join(", ")}` }).optional(),
  })
  .default({ preset: DEFAULT_PRESET, colors: {}, fonts: {} })
  .transform(resolveTheme);

export type ThemeInput = z.input<typeof themeSchema>;
export type Theme = { preset: PresetId; colors: ThemeColors; fonts: { display: FontId; body: FontId }; shape: ShapeId; spacing: SpacingId };

/** Every token of a theme: the preset's, then the wedding's changes. */
export function resolveTheme(input: { preset: PresetId; colors?: Partial<Record<ColorToken, string | undefined>>; fonts?: { display?: FontId; body?: FontId }; shape?: ShapeId; spacing?: SpacingId }): Theme {
  const base = PRESETS[input.preset];
  const colors = Object.fromEntries(COLOR_TOKENS.map((key) => [key, input.colors?.[key] ?? base.colors[key]])) as ThemeColors;
  return {
    preset: input.preset,
    colors,
    fonts: { display: input.fonts?.display ?? base.fonts.display, body: input.fonts?.body ?? base.fonts.body },
    shape: input.shape ?? base.shape,
    spacing: input.spacing ?? base.spacing,
  };
}

/** Pairs [foreground, background, minimum ratio] used by the components. Add one when a component uses a new combination. */
export const CONTRAST_PAIRS: [ColorToken, ColorToken, number][] = [
  ["text", "background", 4.5],
  ["text", "surface", 4.5],
  ["muted", "background", 4.5],
  ["muted", "surface", 4.5],
  ["onPrimary", "primary", 4.5],
  ["accentInk", "background", 4.5],
  ["accentInk", "surface", 4.5],
  // Decorations and large text (monogram, frames, field underlines) on the primary colour.
  ["accent", "primary", 3],
  // Framed buttons on the primary colour, hovered or focused (access screen, personal link).
  ["primary", "accent", 4.5],
];

export function themeIssues(colors: ThemeColors): string[] {
  return CONTRAST_PAIRS.flatMap(([fg, bg, min]) => {
    const ratio = contrastRatio(colors[fg], colors[bg]);
    return ratio < min ? [`theme.colors: ${fg} on ${bg} has a contrast of ${ratio.toFixed(2)}:1, ${min}:1 at least`] : [];
  });
}

const kebab = (key: string) => key.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

/** CSS custom properties of a theme, overriding theme.css (set on <html>, or on any element to preview a theme). */
export function themeStyle(theme: Theme): Record<string, string> {
  const shape = SHAPES[theme.shape];
  const spacing = SPACINGS[theme.spacing];
  return {
    ...Object.fromEntries(Object.entries(theme.colors).map(([key, value]) => [`--color-${kebab(key)}`, value])),
    "--font-display": FONT_STACKS[theme.fonts.display],
    "--font-body": FONT_STACKS[theme.fonts.body],
    "--radius-card": shape.card,
    "--radius-control": shape.control,
    "--radius-field": shape.field,
    "--spacing-section": spacing.section,
    "--spacing-gap": spacing.gap,
  };
}
