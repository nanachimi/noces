import { describe, expect, it } from "vitest";
import { COLOR_TOKENS, contrastRatio, PRESET_IDS, PRESETS, resolveTheme, themeIssues, themeSchema, themeStyle } from "../src/theme";

describe("presets", () => {
  it.each(PRESET_IDS)("%s: every token set, every pair readable (WCAG AA)", (id) => {
    const theme = themeSchema.parse({ preset: id });
    expect(Object.keys(theme.colors).sort()).toEqual([...COLOR_TOKENS].sort());
    expect(themeIssues(theme.colors)).toEqual([]);
    expect(theme).toMatchObject({ preset: id, fonts: PRESETS[id].fonts, shape: PRESETS[id].shape, spacing: PRESETS[id].spacing });
  });
});

describe("a wedding's theme", () => {
  it("starts from classic, and changes any token on top of its preset", () => {
    expect(themeSchema.parse(undefined)).toEqual(resolveTheme({ preset: "classic" }));
    const theme = themeSchema.parse({ preset: "garden", colors: { accent: "#e0b973" }, fonts: { display: "didone" }, shape: "square" });
    expect(theme.colors.accent).toBe("#e0b973");
    expect(theme.colors.primary).toBe(PRESETS.garden.colors.primary);
    expect(theme.fonts).toEqual({ display: "didone", body: "humanist" });
    expect(theme).toMatchObject({ shape: "square", spacing: "airy" });
  });

  it("refuses unknown presets, fonts and colours that are not #rrggbb", () => {
    expect(themeSchema.safeParse({ preset: "baroque" }).success).toBe(false);
    expect(themeSchema.safeParse({ fonts: { body: "Comic Sans" } }).success).toBe(false);
    expect(themeSchema.safeParse({ colors: { primary: "navy" } }).success).toBe(false);
  });

  it("names a hard-to-read pair with its contrast", () => {
    const theme = themeSchema.parse({ colors: { muted: "#bbbbbb" } });
    expect(themeIssues(theme.colors)).toEqual([
      "theme.colors: muted on background has a contrast of 1.84:1, 4.5:1 at least",
      "theme.colors: muted on surface has a contrast of 1.92:1, 4.5:1 at least",
    ]);
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21);
  });

  it("becomes CSS custom properties for every token", () => {
    const style = themeStyle(themeSchema.parse({ preset: "minimal" }));
    expect(style).toMatchObject({
      "--color-on-primary": "#ffffff",
      "--color-accent-ink": "#555555",
      "--radius-card": "0",
      "--radius-control": "0",
      "--spacing-section": "2.5rem",
    });
    expect(style["--font-display"]).toContain("system-ui");
  });
});
