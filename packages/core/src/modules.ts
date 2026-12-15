import type { Celebration, UiLocale, Wedding } from "./config/schema";
import type { PackageMigrations } from "./db/migrations";
import type { AdminSection } from "./admin/i18n/section";
import type { MessageSource } from "./i18n/request";

/** What the menu may depend on: the session's celebrations, kind of code and actions. */
export type SiteSession = {
  celebrations: readonly Celebration[];
  kind: "collective" | "personal";
  /** Actions of the session's code, e.g. "rsvp". */
  actions: readonly string[];
};

/** A wedding as a module sees it: its configuration and the module's own settings. */
export type ModuleContext<S = unknown> = { wedding: Wedding; settings: S };

/** An entry of the guest site's menu. */
export type SiteNavItem<S = unknown> = {
  /** Internal path of the page, e.g. "/programme" (translated through `pathnames`). */
  href: string;
  /** Full message key, e.g. "content.nav.programme". */
  label: string;
  /** Shown only when it returns true for the session (decided on the server). */
  visible?(session: SiteSession, context: ModuleContext<S>): boolean;
  /** Shown as a button: the one thing guests should do (e.g. answer the invitation). */
  emphasis?: boolean;
};

/** An entry of the back-office menu. */
export type AdminNavItem<S = unknown> = {
  href: string;
  label: string;
  /** Shown only when it returns true for the wedding. */
  visible?(context: ModuleContext<S>): boolean;
};

/**
 * What a Noces module brings to the platform. The app lists the modules it offers in
 * `noces.config.ts` (`export const modules`, alias `@noces/app`); each wedding enables some of them
 * with its own settings (`weddings.modules`). Core reads them for migrations, messages, addresses,
 * the guest site's menu and the back-office. A module object is plain data: it is read by
 * proxy.ts too, so it never imports pages or components.
 */
export type NocesModule<S = unknown> = {
  /** Package name without scope, e.g. "guests"; also the namespace of its messages. */
  name: string;
  /** Tables of the module, created for every wedding of the platform (enabled or not). */
  migrations?: PackageMigrations;
  /** Guest-site messages for every language Noces ships. */
  messages?: MessageSource;
  /**
   * Addresses of every page the module may serve: internal path → address, the same or one per
   * language. A page of a module a wedding has not enabled answers 404.
   */
  pathnames?: Record<string, string | Record<UiLocale, string>>;
  /**
   * Validates the module's settings for a wedding (stored with it) and applies defaults; throws a
   * `WeddingConfigError` listing every problem. Without it, the module has no settings.
   */
  settings?(wedding: Wedding, input: unknown): S;
  site?: {
    /** Guest-site menu entries, after the home page, in module order. */
    nav?: SiteNavItem<S>[];
    /**
     * What the module stores about guests, for the privacy page: full message keys, one item of
     * the list "What we store, and why" each. Values: {days}, {date}, {email}.
     */
    privacy?(context: ModuleContext<S>): string[];
  };
  admin?: {
    /** Back-office texts (journal actions included: `journal.action.<action>`). */
    sections?: AdminSection[];
    /** Back-office menu entries, after the dashboard. */
    nav?: AdminNavItem<S>[];
  };
};

/** Types a module with its settings. */
export const defineModule = <S>(module: NocesModule<S>): NocesModule<S> => module;

/** A module a wedding enabled, with its validated settings. */
export type EnabledModule<S = unknown> = { module: NocesModule<S>; settings: S };
