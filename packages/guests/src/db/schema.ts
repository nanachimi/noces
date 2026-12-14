import { accessCodes } from "@noces/core/db";
import { boolean, check, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

/*
 * Tables of the guests module: invited households, their people, the answers per celebration,
 * the personal links (access codes of core) and every answer sent. Core never references them.
 */

/**
 * An invitation: a household (name shown on its link, e.g. "Famille Martin"), the access level of
 * its link, the language of its messages, how many adults and children are invited (names known
 * or not), how to reach it. `answered_at`: last answer, null until the first one.
 */
export const households = pgTable(
  "households",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    name: text("name").notNull(),
    /** Access level id from wedding.config.ts, given to its personal link. */
    level: text("level").notNull(),
    locale: text("locale").notNull(),
    adults: integer("adults").notNull(),
    children: integer("children").notNull().default(0),
    email: text("email"),
    /** WhatsApp number, international format "+<digits>". */
    phone: text("phone"),
    /** For the couple only, never shown to guests. */
    notes: text("notes"),
    answeredAt: timestamp("answered_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [check("households_people_check", sql`${table.adults} >= 1 AND ${table.children} >= 0`)],
);

/** People of a household: named by the couple, then completed or corrected by the household's answer. */
export const guests = pgTable(
  "guests",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    firstName: text("first_name").notNull(),
    lastName: text("last_name").notNull().default(""),
    isChild: boolean("is_child").notNull().default(false),
    sortOrder: integer("sort_order").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("guests_household_id_idx").on(table.householdId, table.sortOrder)],
);

/** Whether a person comes to a celebration (celebration id from wedding.config.ts). */
export const attendance = pgTable(
  "guest_attendance",
  {
    guestId: uuid("guest_id")
      .notNull()
      .references(() => guests.id, { onDelete: "cascade" }),
    celebration: text("celebration").notNull(),
    attending: boolean("attending").notNull(),
  },
  (table) => [primaryKey({ columns: [table.guestId, table.celebration] })],
);

/**
 * Personal links of a household: access codes of kind "personal" (core). One is active at a time;
 * a new link deactivates the previous code. `sent_at`: when the couple marked it as sent.
 */
export const invitationLinks = pgTable(
  "invitation_links",
  {
    codeId: uuid("code_id")
      .primaryKey()
      .references(() => accessCodes.id, { onDelete: "cascade" }),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    sentAt: timestamp("sent_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("invitation_links_household_id_idx").on(table.householdId)],
);

/** Every answer sent, as validated and saved (history); `replaced`: an earlier answer existed. */
export const rsvpSubmissions = pgTable(
  "rsvp_submissions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    householdId: uuid("household_id")
      .notNull()
      .references(() => households.id, { onDelete: "cascade" }),
    codeId: uuid("code_id").references(() => accessCodes.id, { onDelete: "set null" }),
    locale: text("locale").notNull(),
    replaced: boolean("replaced").notNull().default(false),
    payload: jsonb("payload").notNull(),
    submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("rsvp_submissions_household_id_idx").on(table.householdId, table.submittedAt)],
);
