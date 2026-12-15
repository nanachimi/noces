import type { FontId, ShapeId, SpacingId, ThemeColors } from "./tokens";

/** A complete theme: every token chosen together. A wedding starts from one and may change any token. */
export type ThemePreset = { colors: ThemeColors; fonts: { display: FontId; body: FontId }; shape: ShapeId; spacing: SpacingId };

export const PRESETS = {
  /** Navy and gold, a classic serif: the look of the first Noces site. */
  classic: {
    colors: {
      primary: "#1f2a44",
      onPrimary: "#ffffff",
      background: "#fbfaf7",
      surface: "#ffffff",
      text: "#1f2a44",
      muted: "#4a5568",
      accent: "#c9a96e",
      accentInk: "#7a5c2e",
      border: "#e7dfd3",
    },
    fonts: { display: "classic-serif", body: "modern-sans" },
    shape: "pill",
    spacing: "airy",
  },
  /** Deep green and wheat, a soft humanist type: country houses, gardens. */
  garden: {
    colors: {
      primary: "#2f4a3a",
      onPrimary: "#ffffff",
      background: "#f7f5ee",
      surface: "#ffffff",
      text: "#22302a",
      muted: "#4d5a52",
      accent: "#d9b46c",
      accentInk: "#6b5524",
      border: "#e2ddcf",
    },
    fonts: { display: "elegant-serif", body: "humanist" },
    shape: "soft",
    spacing: "airy",
  },
  /** Sea blue and terracotta, a high-contrast serif: the seaside, the south. */
  riviera: {
    colors: {
      primary: "#16426b",
      onPrimary: "#ffffff",
      background: "#f6f8fa",
      surface: "#ffffff",
      text: "#13283d",
      muted: "#475a6b",
      accent: "#e8a87c",
      accentInk: "#9a4a1c",
      border: "#d9e2ea",
    },
    fonts: { display: "didone", body: "modern-sans" },
    shape: "pill",
    spacing: "airy",
  },
  /** Black and white, one sans-serif, square corners: a city wedding. */
  minimal: {
    colors: {
      primary: "#111111",
      onPrimary: "#ffffff",
      background: "#ffffff",
      surface: "#f7f7f7",
      text: "#111111",
      muted: "#555555",
      accent: "#b8b8b8",
      accentInk: "#555555",
      border: "#e5e5e5",
    },
    fonts: { display: "modern-sans", body: "modern-sans" },
    shape: "square",
    spacing: "compact",
  },
} as const satisfies Record<string, ThemePreset>;

export type PresetId = keyof typeof PRESETS;
export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];
export const DEFAULT_PRESET: PresetId = "classic";
