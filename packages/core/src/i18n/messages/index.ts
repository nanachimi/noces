import type { UiLocale } from "../../config/schema";
import { de } from "./de";
import { en } from "./en";
import { type CoreMessages, fr } from "./fr";

export type { CoreMessages };
export const coreMessages: Record<UiLocale, CoreMessages> = { fr, de, en };
