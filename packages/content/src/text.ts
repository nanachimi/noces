/**
 * A text of the configuration in `locale`. Every text is checked for every language of the
 * wedding when it is saved, and pages only serve those languages; the first text is a last resort.
 */
export const tr = (value: Readonly<Record<string, string>>, locale: string) => value[locale] ?? Object.values(value)[0] ?? "";
