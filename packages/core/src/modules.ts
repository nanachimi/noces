import type { PackageMigrations } from "./db/migrations";
import type { AdminSection } from "./admin/i18n/section";
import type { MessageSource } from "./i18n/request";

/** An entry of the back-office menu. */
export type AdminNavItem = { href: string; label: string };

/**
 * What a Noces module brings to a wedding. The app lists its modules next to its configuration
 * (`export const modules` in wedding.config.ts); core reads them for migrations, messages and
 * the back-office.
 */
export type NocesModule = {
  /** Package name without scope, e.g. "rsvp"; also the namespace of its messages. */
  name: string;
  migrations?: PackageMigrations;
  /** Guest-site messages for every language Noces ships. */
  messages?: MessageSource;
  admin?: {
    /** Back-office texts (journal actions included: `journal.action.<action>`). */
    sections?: AdminSection[];
    /** Back-office menu entries, after the dashboard. */
    nav?: AdminNavItem[];
  };
};
