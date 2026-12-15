import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

/*
 * Core tables. Platform tables (weddings, accounts, memberships, sign-in attempts) are shared by
 * every wedding. Every other table belongs to one wedding: its `wedding_id` column defaults to the
 * wedding of the transaction (`withWedding`) and Postgres row-level security shows a transaction
 * only the rows of its wedding (migration 0001). Modules add their own tables the same way
 * (`weddingIdColumn()` and `SELECT noces_isolate('<table>')` in their migration); core never
 * references a module.
 */

/** Weddings served by this platform: address (`slug`), configuration and enabled modules. */
export const weddings = pgTable("weddings", {
  id: uuid("id").primaryKey().defaultRandom(),
  /** Address of the wedding: <slug>.<NOCES_ROOT_DOMAIN>. */
  slug: text("slug").notNull().unique(),
  /**
   * Configuration as entered (`WeddingInput`), validated by `defineWedding` when written and when
   * read. Null: a wedding carried over from a one-wedding install, waiting for its import.
   */
  config: jsonb("config"),
  /** Enabled modules with their settings, `[{ name, settings }]`, validated by each module. */
  modules: jsonb("modules").$type<{ name: string; settings?: unknown }[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/**
 * `wedding_id` of a table that belongs to one wedding: filled from the transaction's wedding
 * (`noces_current_wedding()`, null outside `withWedding`, so an insert outside fails).
 */
export const weddingIdColumn = () =>
  uuid("wedding_id")
    .notNull()
    .default(sql`noces_current_wedding()`)
    .references(() => weddings.id, { onDelete: "cascade" });

/**
 * Access codes. A collective code is typed on the access screen: only its argon2id hash checks
 * the input, plus an encrypted copy (`code_cipher`) to show it in the back-office. A personal link
 * (created by the guests module) has no code: its token is derived from the id and only the
 * SHA-256 of the token is stored (`token_hash`).
 */
export const accessCodes = pgTable(
  "access_codes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    weddingId: weddingIdColumn(),
    kind: text("kind", { enum: ["collective", "personal"] }).notNull().default("collective"),
    codeHash: text("code_hash"),
    codeCipher: text("code_cipher"),
    tokenHash: text("token_hash").unique(),
    label: text("label").notNull(),
    /** Access level id of the wedding's configuration; an unknown level opens nothing. */
    level: text("level").notNull(),
    /** Actions declared by modules (e.g. "rsvp"); a collective code usually has none. */
    actions: text("actions").array().notNull().default(sql`'{}'::text[]`),
    maxUses: integer("max_uses"),
    useCount: integer("use_count").notNull().default(0),
    expiresAt: timestamp("expires_at", { withTimezone: true }),
    active: boolean("active").notNull().default(true),
    /** Test code: no first and last name asked after the code. */
    isTest: boolean("is_test").notNull().default(false),
    firstUsedAt: timestamp("first_used_at", { withTimezone: true }),
    lastUsedAt: timestamp("last_used_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("access_codes_wedding_id_idx").on(table.weddingId),
    check(
      "access_codes_kind_check",
      sql`(${table.kind} = 'collective' AND ${table.codeHash} IS NOT NULL) OR (${table.kind} = 'personal' AND ${table.tokenHash} IS NOT NULL)`,
    ),
  ],
);

/** Code attempts, for rate limiting. The IP is only stored as a keyed hash; purged after the retention period. */
export const accessLog = pgTable(
  "access_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    weddingId: weddingIdColumn(),
    ipHash: text("ip_hash").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
    success: boolean("success").notNull(),
  },
  (table) => [index("access_log_wedding_id_ip_hash_attempted_at_idx").on(table.weddingId, table.ipHash, table.attemptedAt)],
);

/** People who entered with a collective code (first and last name asked after the code, except test codes). */
export const accessCodeEntries = pgTable(
  "access_code_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    weddingId: weddingIdColumn(),
    codeId: uuid("code_id")
      .notNull()
      .references(() => accessCodes.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    locale: text("locale").notNull(),
    enteredAt: timestamp("entered_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("access_code_entries_code_id_entered_at_idx").on(table.codeId, table.enteredAt), index("access_code_entries_wedding_id_entered_at_idx").on(table.weddingId, table.enteredAt)],
);

/**
 * Accounts (platform): one per person, argon2id password, language of the back-office. An account
 * opens the back-office of the weddings it is a member of (`wedding_members`).
 */
export const adminUsers = pgTable(
  "admin_users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    email: text("email").notNull(),
    name: text("name").notNull(),
    passwordHash: text("password_hash").notNull(),
    locale: text("locale").notNull(),
    active: boolean("active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  },
  (table) => [uniqueIndex("admin_users_email_idx").on(table.email)],
);

/** Who manages which wedding (platform): an account and a wedding. */
export const weddingMembers = pgTable(
  "wedding_members",
  {
    weddingId: uuid("wedding_id")
      .notNull()
      .references(() => weddings.id, { onDelete: "cascade" }),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    role: text("role", { enum: ["owner"] }).notNull().default("owner"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.weddingId, table.adminId] }), index("wedding_members_admin_id_idx").on(table.adminId)],
);

/** Back-office login attempts (platform, rate limiting); hashed IP, purged after 90 days. */
export const adminLoginLog = pgTable(
  "admin_login_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    ipHash: text("ip_hash").notNull(),
    email: text("email").notNull(),
    success: boolean("success").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("admin_login_log_ip_hash_attempted_at_idx").on(table.ipHash, table.attemptedAt), index("admin_login_log_email_attempted_at_idx").on(table.email, table.attemptedAt)],
);

/**
 * Audit log of a wedding: who (account and its e-mail at the time), what (an action key translated
 * in the reader's language with its `params`), when. Never modified or purged by the site.
 */
export const adminAuditLog = pgTable(
  "admin_audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    weddingId: weddingIdColumn(),
    adminId: uuid("admin_id").references(() => adminUsers.id, { onDelete: "set null" }),
    adminEmail: text("admin_email").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    params: jsonb("params").$type<Record<string, string | number>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("admin_audit_log_wedding_id_created_at_idx").on(table.weddingId, table.createdAt)],
);
