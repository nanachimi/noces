-- Many weddings on one platform (phase 4). Platform tables: weddings, wedding_members, admin_users,
-- admin_login_log. Every other table belongs to one wedding: wedding_id, filled from the
-- transaction's wedding, and row-level security so that a transaction sees only its wedding.

-- The wedding of the current transaction (set by withWedding), null outside.
CREATE FUNCTION noces_current_wedding() RETURNS uuid LANGUAGE sql STABLE AS $$
  SELECT nullif(current_setting('noces.wedding_id', true), '')::uuid
$$;
--> statement-breakpoint
CREATE TABLE "weddings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"config" jsonb,
	"modules" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "weddings_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "wedding_members" (
	"wedding_id" uuid NOT NULL,
	"admin_id" uuid NOT NULL,
	"role" text DEFAULT 'owner' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "wedding_members_wedding_id_admin_id_pk" PRIMARY KEY("wedding_id","admin_id")
);
--> statement-breakpoint
ALTER TABLE "wedding_members" ADD CONSTRAINT "wedding_members_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "wedding_members" ADD CONSTRAINT "wedding_members_admin_id_admin_users_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admin_users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "wedding_members_admin_id_idx" ON "wedding_members" USING btree ("admin_id");--> statement-breakpoint

-- A one-wedding install (v0.3.0 and before) keeps its data: a wedding without configuration takes
-- it, with every existing account as a member; `wedding:import` then gives it its address and
-- configuration.
INSERT INTO "weddings" ("slug")
  SELECT 'imported'
  WHERE EXISTS (SELECT 1 FROM "access_codes") OR EXISTS (SELECT 1 FROM "access_log") OR EXISTS (SELECT 1 FROM "admin_audit_log") OR EXISTS (SELECT 1 FROM "admin_users");
--> statement-breakpoint
INSERT INTO "wedding_members" ("wedding_id", "admin_id")
  SELECT "weddings"."id", "admin_users"."id" FROM "weddings" CROSS JOIN "admin_users" WHERE "weddings"."slug" = 'imported';
--> statement-breakpoint
ALTER TABLE "access_codes" ADD COLUMN "wedding_id" uuid;--> statement-breakpoint
ALTER TABLE "access_log" ADD COLUMN "wedding_id" uuid;--> statement-breakpoint
ALTER TABLE "access_code_entries" ADD COLUMN "wedding_id" uuid;--> statement-breakpoint
ALTER TABLE "admin_audit_log" ADD COLUMN "wedding_id" uuid;--> statement-breakpoint
UPDATE "access_codes" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'imported');--> statement-breakpoint
UPDATE "access_log" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'imported');--> statement-breakpoint
UPDATE "access_code_entries" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'imported');--> statement-breakpoint
UPDATE "admin_audit_log" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'imported');--> statement-breakpoint
ALTER TABLE "access_codes" ALTER COLUMN "wedding_id" SET NOT NULL, ALTER COLUMN "wedding_id" SET DEFAULT noces_current_wedding();--> statement-breakpoint
ALTER TABLE "access_log" ALTER COLUMN "wedding_id" SET NOT NULL, ALTER COLUMN "wedding_id" SET DEFAULT noces_current_wedding();--> statement-breakpoint
ALTER TABLE "access_code_entries" ALTER COLUMN "wedding_id" SET NOT NULL, ALTER COLUMN "wedding_id" SET DEFAULT noces_current_wedding();--> statement-breakpoint
ALTER TABLE "admin_audit_log" ALTER COLUMN "wedding_id" SET NOT NULL, ALTER COLUMN "wedding_id" SET DEFAULT noces_current_wedding();--> statement-breakpoint
ALTER TABLE "access_codes" ADD CONSTRAINT "access_codes_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "access_log" ADD CONSTRAINT "access_log_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "access_code_entries" ADD CONSTRAINT "access_code_entries_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_audit_log" ADD CONSTRAINT "admin_audit_log_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
DROP INDEX "access_code_entries_entered_at_idx";--> statement-breakpoint
DROP INDEX "access_log_ip_hash_attempted_at_idx";--> statement-breakpoint
DROP INDEX "admin_audit_log_created_at_idx";--> statement-breakpoint
CREATE INDEX "access_codes_wedding_id_idx" ON "access_codes" USING btree ("wedding_id");--> statement-breakpoint
CREATE INDEX "access_log_wedding_id_ip_hash_attempted_at_idx" ON "access_log" USING btree ("wedding_id","ip_hash","attempted_at");--> statement-breakpoint
CREATE INDEX "access_code_entries_wedding_id_entered_at_idx" ON "access_code_entries" USING btree ("wedding_id","entered_at");--> statement-breakpoint
CREATE INDEX "admin_audit_log_wedding_id_created_at_idx" ON "admin_audit_log" USING btree ("wedding_id","created_at");--> statement-breakpoint

-- Row-level security. Pages and actions run their queries as noces_tenant (no bypass), inside a
-- transaction bound to one wedding (withWedding). The role is shared by the databases of a server.
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'noces_tenant') THEN
    CREATE ROLE noces_tenant NOLOGIN;
  END IF;
END
$$;
--> statement-breakpoint
GRANT noces_tenant TO CURRENT_USER;--> statement-breakpoint
GRANT USAGE ON SCHEMA public TO noces_tenant;--> statement-breakpoint

-- Binds a table with a wedding_id column to the wedding of the transaction: only its rows are
-- read, written or deleted, for every role (FORCE: the owner too, superusers aside). Modules call
-- it in their migrations for each of their tables.
CREATE FUNCTION noces_isolate(target regclass) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  EXECUTE format('ALTER TABLE %s ENABLE ROW LEVEL SECURITY', target);
  EXECUTE format('ALTER TABLE %s FORCE ROW LEVEL SECURITY', target);
  EXECUTE format('CREATE POLICY noces_wedding ON %s USING (wedding_id = noces_current_wedding()) WITH CHECK (wedding_id = noces_current_wedding())', target);
  EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON %s TO noces_tenant', target);
END
$$;
--> statement-breakpoint
SELECT noces_isolate('access_codes');--> statement-breakpoint
SELECT noces_isolate('access_log');--> statement-breakpoint
SELECT noces_isolate('access_code_entries');--> statement-breakpoint
SELECT noces_isolate('admin_audit_log');--> statement-breakpoint
-- The journal shows the current name of an action's author.
GRANT SELECT ("id", "name") ON "admin_users" TO noces_tenant;
