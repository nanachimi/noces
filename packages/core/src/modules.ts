import type { Celebration, UiLocale } from "./config/schema";
import type { PackageMigrations } from "./db/migrations";
import type { AdminSection } from "./admin/i18n/section";
import type { MessageSource } from "./i18n/request";

/** An entry of the back-office menu. */
export type AdminNavItem = { href: string; label: string };

/** What the menu may depend on: the session's celebrations, kind of code and actions. */
export type SiteSession = {
  celebrations: readonly Celebration[];
  kind: "collective" | "personal";
  /** Actions of the session's code, e.g. "rsvp". */
  actions: readonly string[];
};

/** An entry of the guest site's menu. */
export type SiteNavItem = {
  /** Internal path of the page, e.g. "/programme" (translated through `pathnames`). */
  href: string;
  /** Full message key, e.g. "content.nav.programme". */
  label: string;
  /** Shown only when it returns true for the session (decided on the server). */
  visible?: (session: SiteSession) => boolean;
  /** Shown as a button: the one thing guests should do (e.g. answer the invitation). */
  emphasis?: boolean;
};

/**
 * What a Noces module brings to a wedding. The app lists its modules next to its configuration
 * (`export const modules` in wedding.config.ts); core reads them for migrations, messages,
 * addresses, the guest site's menu and the back-office. A module object is plain data: it is
 * read by proxy.ts too, so it never imports pages or components.
 */
export type NocesModule = {
  /** Package name without scope, e.g. "rsvp"; also the namespace of its messages. */
  name: string;
  migrations?: PackageMigrations;
  /** Guest-site messages for every language Noces ships. */
  messages?: MessageSource;
  /** Addresses of the module's pages: internal path → address, the same or one per language. */
  pathnames?: Record<string, string | Record<UiLocale, string>>;
  site?: {
    /** Guest-site menu entries, after the home page, in module order. */
    nav?: SiteNavItem[];
    /**
     * What the module stores about guests, for the privacy page: full message keys, one item of
     * the list "What we store, and why" each. Values: {days}, {date}, {email}.
     */
    privacy?: string[];
  };
  admin?: {
    /** Back-office texts (journal actions included: `journal.action.<action>`). */
    sections?: AdminSection[];
    /** Back-office menu entries, after the dashboard. */
    nav?: AdminNavItem[];
  };
};
