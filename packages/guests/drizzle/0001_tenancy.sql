-- Many weddings on one platform (phase 4): every table of the module belongs to one wedding
-- (wedding_id, filled from the transaction's wedding) with row-level security (noces_isolate, core
-- migration 0001). Rows of a one-wedding install go to the wedding that carried its data over.
ALTER TABLE "households" ADD COLUMN "wedding_id" uuid;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "wedding_id" uuid;--> statement-breakpoint
ALTER TABLE "guest_attendance" ADD COLUMN "wedding_id" uuid;--> statement-breakpoint
ALTER TABLE "invitation_links" ADD COLUMN "wedding_id" uuid;--> statement-breakpoint
ALTER TABLE "rsvp_submissions" ADD COLUMN "wedding_id" uuid;--> statement-breakpoint
INSERT INTO "weddings" ("slug")
  SELECT 'imported'
  WHERE NOT EXISTS (SELECT 1 FROM "weddings" WHERE "slug" = 'imported') AND EXISTS (SELECT 1 FROM "households");
--> statement-breakpoint
UPDATE "households" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'imported');--> statement-breakpoint
UPDATE "guests" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'imported');--> statement-breakpoint
UPDATE "guest_attendance" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'imported');--> statement-breakpoint
UPDATE "invitation_links" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'imported');--> statement-breakpoint
UPDATE "rsvp_submissions" SET "wedding_id" = (SELECT "id" FROM "weddings" WHERE "slug" = 'imported');--> statement-breakpoint
ALTER TABLE "households" ALTER COLUMN "wedding_id" SET NOT NULL, ALTER COLUMN "wedding_id" SET DEFAULT noces_current_wedding();--> statement-breakpoint
ALTER TABLE "guests" ALTER COLUMN "wedding_id" SET NOT NULL, ALTER COLUMN "wedding_id" SET DEFAULT noces_current_wedding();--> statement-breakpoint
ALTER TABLE "guest_attendance" ALTER COLUMN "wedding_id" SET NOT NULL, ALTER COLUMN "wedding_id" SET DEFAULT noces_current_wedding();--> statement-breakpoint
ALTER TABLE "invitation_links" ALTER COLUMN "wedding_id" SET NOT NULL, ALTER COLUMN "wedding_id" SET DEFAULT noces_current_wedding();--> statement-breakpoint
ALTER TABLE "rsvp_submissions" ALTER COLUMN "wedding_id" SET NOT NULL, ALTER COLUMN "wedding_id" SET DEFAULT noces_current_wedding();--> statement-breakpoint
ALTER TABLE "households" ADD CONSTRAINT "households_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guests" ADD CONSTRAINT "guests_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guest_attendance" ADD CONSTRAINT "guest_attendance_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "invitation_links" ADD CONSTRAINT "invitation_links_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "rsvp_submissions" ADD CONSTRAINT "rsvp_submissions_wedding_id_weddings_id_fk" FOREIGN KEY ("wedding_id") REFERENCES "public"."weddings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "households_wedding_id_idx" ON "households" USING btree ("wedding_id");--> statement-breakpoint
CREATE INDEX "guests_wedding_id_idx" ON "guests" USING btree ("wedding_id");--> statement-breakpoint
CREATE INDEX "guest_attendance_wedding_id_idx" ON "guest_attendance" USING btree ("wedding_id");--> statement-breakpoint
CREATE INDEX "invitation_links_wedding_id_idx" ON "invitation_links" USING btree ("wedding_id");--> statement-breakpoint
CREATE INDEX "rsvp_submissions_wedding_id_idx" ON "rsvp_submissions" USING btree ("wedding_id");--> statement-breakpoint
SELECT noces_isolate('households');--> statement-breakpoint
SELECT noces_isolate('guests');--> statement-breakpoint
SELECT noces_isolate('guest_attendance');--> statement-breakpoint
SELECT noces_isolate('invitation_links');--> statement-breakpoint
SELECT noces_isolate('rsvp_submissions');
