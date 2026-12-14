import type { Celebration, Wedding } from "./schema";

/** "C&S": from the configuration, else the partners' initials. */
export function monogram(wedding: Wedding): string {
  if (wedding.couple.monogram) return wedding.couple.monogram;
  const [a, b] = wedding.couple.partners;
  return `${a.firstName.charAt(0)}&${b.firstName.charAt(0)}`.toUpperCase();
}

/**
 * Celebrations an access level reveals, in chronological order. An unknown level reveals
 * nothing: visibility is always decided on the server from this list.
 */
export function celebrationsFor(wedding: Wedding, levelId: string): Celebration[] {
  const level = wedding.accessLevels.find((l) => l.id === levelId);
  if (!level) return [];
  return wedding.celebrations
    .filter((c) => level.celebrations.includes(c.id))
    .sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
}
