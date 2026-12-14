import { languageIssues, localizedSchema, type Wedding, WeddingConfigError } from "@noces/core/config";
import { z } from "zod";

/*
 * Settings of the guests module, next to wedding.config.ts. The RSVP itself is configured in the
 * wedding: which celebrations ask for an answer (`celebrations[].rsvp`), the deadline and the most
 * people per invitation (`rsvp`).
 */

export const guestsSchema = z
  .object({
    /**
     * Message sent with each personal link, in every language: "{name}" (who the invitation is
     * for), "{couple}" (first names), "{url}" (the link, required). Default: the text of the module.
     */
    message: localizedSchema.optional(),
    /** Subject of the e-mail that carries the message. Default: the text of the module. */
    subject: localizedSchema.optional(),
  })
  .default({});

export type GuestsInput = z.input<typeof guestsSchema>;
export type GuestsConfig = z.output<typeof guestsSchema>;

export function guestsIssues(config: GuestsConfig, wedding: Wedding): string[] {
  const issues = languageIssues(config, wedding.locales.supported, "guests");
  for (const [locale, text] of Object.entries(config.message ?? {})) {
    if (!text.includes("{url}")) issues.push(`guests.message.${locale}: must contain {url}, where the personal link goes`);
  }
  return issues;
}

export function defineGuests(wedding: Wedding, input: GuestsInput = {}): GuestsConfig {
  const parsed = guestsSchema.safeParse(input);
  if (!parsed.success) throw new WeddingConfigError(parsed.error.issues.map((issue) => `guests.${issue.path.join(".")}: ${issue.message}`));
  const issues = guestsIssues(parsed.data, wedding);
  if (issues.length > 0) throw new WeddingConfigError(issues);
  return parsed.data;
}

/** Celebrations an access level shows that ask for an answer, in order. */
export function rsvpCelebrations<C extends { id: string; rsvp: boolean }>(visible: readonly C[]) {
  return visible.filter((c) => c.rsvp);
}
