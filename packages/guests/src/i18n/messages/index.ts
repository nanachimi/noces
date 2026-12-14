import type { UiLocale } from "@noces/core/config";
import { de } from "./de";
import { en } from "./en";
import { fr, type GuestsMessages } from "./fr";

export type { GuestsMessages };
export const guestsMessages: Record<UiLocale, GuestsMessages> = { fr, de, en };
