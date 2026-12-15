import { contentModule } from "@noces/content/module";
import type { NocesModule } from "@noces/core/modules";
import { guestsModule } from "@noces/guests/module";

/*
 * The modules this app offers, in dependency order (alias `@noces/app`). Each wedding enables some
 * of them with its own settings (see weddings/<slug>/wedding.ts); their tables exist for all.
 */
export const modules: NocesModule[] = [contentModule, guestsModule];
