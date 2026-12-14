import type { UiLocale } from "@noces/core/config";
import { de } from "./de";
import { en } from "./en";
import { type ContentMessages, fr } from "./fr";

export type { ContentMessages };
export const contentMessages: Record<UiLocale, ContentMessages> = { fr, de, en };
