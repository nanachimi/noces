import { type Wedding, type WeddingInput, weddingSchema } from "./schema";
import { themeIssues } from "@noces/ui/theme";

export class WeddingConfigError extends Error {
  constructor(readonly issues: string[]) {
    super(`Invalid wedding configuration:\n${issues.map((issue) => `  - ${issue}`).join("\n")}`);
    this.name = "WeddingConfigError";
  }
}

/** Every localized text (an object whose keys are all two-letter codes) with its path. */
function localizedTexts(value: unknown, path: string[] = []): { path: string; text: Record<string, unknown> }[] {
  if (Array.isArray(value)) return value.flatMap((item, i) => localizedTexts(item, [...path, String(i)]));
  if (value === null || typeof value !== "object") return [];
  const entries = Object.entries(value);
  const isLocalized = entries.length > 0 && entries.every(([key, v]) => /^[a-z]{2}$/.test(key) && typeof v === "string");
  if (isLocalized) return [{ path: path.join("."), text: value as Record<string, unknown> }];
  return entries.flatMap(([key, v]) => localizedTexts(v, [...path, key]));
}

/** Rules that span several fields: references between ids, languages, uniqueness. */
function crossChecks(wedding: Wedding): string[] {
  const issues: string[] = [];
  const { supported, default: fallback } = wedding.locales;
  if (new Set(supported).size !== supported.length) issues.push("locales.supported: a language is listed twice");
  if (!supported.includes(fallback)) issues.push(`locales.default: "${fallback}" is not in locales.supported`);

  const celebrationIds = wedding.celebrations.map((c) => c.id);
  for (const duplicate of celebrationIds.filter((value, i) => celebrationIds.indexOf(value) !== i)) {
    issues.push(`celebrations: id "${duplicate}" is used twice`);
  }
  const levelIds = wedding.accessLevels.map((l) => l.id);
  for (const duplicate of levelIds.filter((value, i) => levelIds.indexOf(value) !== i)) {
    issues.push(`accessLevels: id "${duplicate}" is used twice`);
  }
  wedding.accessLevels.forEach((level, i) => {
    for (const ref of level.celebrations) {
      if (!celebrationIds.includes(ref)) issues.push(`accessLevels.${i}.celebrations: unknown celebration "${ref}"`);
    }
  });
  if (wedding.celebrations.some((c) => c.rsvp) && !wedding.rsvp) {
    issues.push("rsvp: a celebration asks for an RSVP but no rsvp.deadline is set");
  }

  issues.push(...themeIssues(wedding.theme.colors));
  const lastCelebration = [...wedding.celebrations].sort((a, b) => b.date.localeCompare(a.date))[0];
  if (lastCelebration && wedding.legal.deletionDate <= lastCelebration.date) {
    issues.push("legal.deletionDate: must come after the last celebration");
  }

  // Every text in every supported language: parity is checked here, not discovered by guests.
  issues.push(...languageIssues(wedding, supported));
  return issues;
}

/**
 * Texts of `value` missing a supported language or written in another one, with their path
 * (`prefix` first). Modules check their own configuration with it.
 */
export function languageIssues(value: unknown, supported: readonly string[], prefix = ""): string[] {
  return localizedTexts(value, prefix ? [prefix] : []).flatMap(({ path, text }) => [
    ...supported.filter((lang) => !(lang in text)).map((lang) => `${path}: missing "${lang}" text`),
    ...Object.keys(text).filter((lang) => !supported.includes(lang)).map((lang) => `${path}: "${lang}" is not a supported language`),
  ]);
}

/**
 * Validates a wedding configuration and returns it with defaults applied. Throws a
 * `WeddingConfigError` listing every problem at once, so a misconfigured site never starts.
 */
export function defineWedding(input: WeddingInput): Wedding {
  const parsed = weddingSchema.safeParse(input);
  if (!parsed.success) {
    throw new WeddingConfigError(parsed.error.issues.map((issue) => `${issue.path.join(".") || "(root)"}: ${issue.message}`));
  }
  const issues = crossChecks(parsed.data);
  if (issues.length > 0) throw new WeddingConfigError(issues);
  return parsed.data;
}

