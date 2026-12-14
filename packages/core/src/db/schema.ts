import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";

/*
 * Core tables of every Noces wedding: access codes and links, entry log, back-office accounts and
 * audit log. Modules add their own tables in their own packages (and may reference these ones;
 * core never references a module).
 */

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
    kind: text("kind", { enum: ["collective", "personal"] }).notNull().default("collective"),
    codeHash: text("code_hash"),
    codeCipher: text("code_cipher"),
    tokenHash: text("token_hash").unique(),
    label: text("label").notNull(),
    /** Access level id from wedding.config.ts; an unknown level opens nothing. */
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
    ipHash: text("ip_hash").notNull(),
    attemptedAt: timestamp("attempted_at", { withTimezone: true }).notNull().defaultNow(),
    success: boolean("success").notNull(),
  },
  (table) => [index("access_log_ip_hash_attempted_at_idx").on(table.ipHash, table.attemptedAt)],
);

/** People who entered with a collective code (first and last name asked after the code, except test codes). */
export const accessCodeEntries = pgTable(
  "access_code_entries",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    codeId: uuid("code_id")
      .notNull()
      .references(() => accessCodes.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull(),
    locale: text("locale").notNull(),
    enteredAt: timestamp("entered_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("access_code_entries_code_id_entered_at_idx").on(table.codeId, table.enteredAt), index("access_code_entries_entered_at_idx").on(table.enteredAt)],
);

/** Back-office accounts: one per person, argon2id password, language of the back-office. */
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

/** Back-office login attempts (rate limiting); hashed IP, purged after 90 days. */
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
 * Audit log: who (account and its e-mail at the time), what (an action key translated in the
 * reader's language with its `params`), when. Never modified or purged by the site.
 */
export const adminAuditLog = pgTable(
  "admin_audit_log",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    adminId: uuid("admin_id").references(() => adminUsers.id, { onDelete: "set null" }),
    adminEmail: text("admin_email").notNull(),
    action: text("action").notNull(),
    targetType: text("target_type"),
    targetId: text("target_id"),
    params: jsonb("params").$type<Record<string, string | number>>().notNull().default({}),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("admin_audit_log_created_at_idx").on(table.createdAt)],
);
