import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_announcements_grades" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum__announcements_v_version_grades" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum_events_grades" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum__events_v_version_grades" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum_news_grades" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum__news_v_version_grades" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum_school_settings_grades_offered" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum__school_settings_v_version_grades_offered" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum_app_devices_grades" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum_app_devices_platform" AS ENUM('ios', 'android');
  CREATE TYPE "public"."enum_app_alerts_status" AS ENUM('sending', 'sent', 'failed');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'checkAppAlerts' BEFORE 'schedulePublish';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'checkAppAlerts' BEFORE 'schedulePublish';
  CREATE TABLE "announcements_grades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_announcements_grades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_announcements_v_version_grades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__announcements_v_version_grades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "events_grades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_events_grades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_events_v_version_grades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__events_v_version_grades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "news_grades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_news_grades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_news_v_version_grades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__news_v_version_grades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "school_settings_grades_offered" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_school_settings_grades_offered",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_school_settings_v_version_grades_offered" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__school_settings_v_version_grades_offered",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "app_devices_grades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_app_devices_grades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "app_devices" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"school_id" integer,
  	"token" varchar NOT NULL,
  	"platform" "enum_app_devices_platform",
  	"last_seen" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "app_alerts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"school_id" integer,
  	"key" varchar NOT NULL,
  	"announcement_id" numeric NOT NULL,
  	"run" numeric NOT NULL,
  	"title" varchar,
  	"until" timestamp(3) with time zone,
  	"status" "enum_app_alerts_status" NOT NULL,
  	"phones" numeric,
  	"sent" numeric,
  	"pending" jsonb,
  	"tickets" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "announcements" ADD COLUMN "hide_from_app" boolean DEFAULT false;
  ALTER TABLE "announcements" ADD COLUMN "alert_phones" boolean DEFAULT true;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_hide_from_app" boolean DEFAULT false;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_alert_phones" boolean DEFAULT true;
  ALTER TABLE "events" ADD COLUMN "hide_from_app" boolean DEFAULT false;
  ALTER TABLE "_events_v" ADD COLUMN "version_hide_from_app" boolean DEFAULT false;
  ALTER TABLE "news" ADD COLUMN "hide_from_app" boolean DEFAULT false;
  ALTER TABLE "_news_v" ADD COLUMN "version_hide_from_app" boolean DEFAULT false;
  ALTER TABLE "schools" ADD COLUMN "app_code" varchar;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "app_devices_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "app_alerts_id" integer;
  ALTER TABLE "announcements_grades" ADD CONSTRAINT "announcements_grades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."announcements"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_announcements_v_version_grades" ADD CONSTRAINT "_announcements_v_version_grades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_announcements_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "events_grades" ADD CONSTRAINT "events_grades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_events_v_version_grades" ADD CONSTRAINT "_events_v_version_grades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_events_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "news_grades" ADD CONSTRAINT "news_grades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."news"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_news_v_version_grades" ADD CONSTRAINT "_news_v_version_grades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_news_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "school_settings_grades_offered" ADD CONSTRAINT "school_settings_grades_offered_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."school_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_school_settings_v_version_grades_offered" ADD CONSTRAINT "_school_settings_v_version_grades_offered_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_school_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "app_devices_grades" ADD CONSTRAINT "app_devices_grades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."app_devices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "app_devices" ADD CONSTRAINT "app_devices_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "app_alerts" ADD CONSTRAINT "app_alerts_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "announcements_grades_order_idx" ON "announcements_grades" USING btree ("order");
  CREATE INDEX "announcements_grades_parent_idx" ON "announcements_grades" USING btree ("parent_id");
  CREATE INDEX "_announcements_v_version_grades_order_idx" ON "_announcements_v_version_grades" USING btree ("order");
  CREATE INDEX "_announcements_v_version_grades_parent_idx" ON "_announcements_v_version_grades" USING btree ("parent_id");
  CREATE INDEX "events_grades_order_idx" ON "events_grades" USING btree ("order");
  CREATE INDEX "events_grades_parent_idx" ON "events_grades" USING btree ("parent_id");
  CREATE INDEX "_events_v_version_grades_order_idx" ON "_events_v_version_grades" USING btree ("order");
  CREATE INDEX "_events_v_version_grades_parent_idx" ON "_events_v_version_grades" USING btree ("parent_id");
  CREATE INDEX "news_grades_order_idx" ON "news_grades" USING btree ("order");
  CREATE INDEX "news_grades_parent_idx" ON "news_grades" USING btree ("parent_id");
  CREATE INDEX "_news_v_version_grades_order_idx" ON "_news_v_version_grades" USING btree ("order");
  CREATE INDEX "_news_v_version_grades_parent_idx" ON "_news_v_version_grades" USING btree ("parent_id");
  CREATE INDEX "school_settings_grades_offered_order_idx" ON "school_settings_grades_offered" USING btree ("order");
  CREATE INDEX "school_settings_grades_offered_parent_idx" ON "school_settings_grades_offered" USING btree ("parent_id");
  CREATE INDEX "_school_settings_v_version_grades_offered_order_idx" ON "_school_settings_v_version_grades_offered" USING btree ("order");
  CREATE INDEX "_school_settings_v_version_grades_offered_parent_idx" ON "_school_settings_v_version_grades_offered" USING btree ("parent_id");
  CREATE INDEX "app_devices_grades_order_idx" ON "app_devices_grades" USING btree ("order");
  CREATE INDEX "app_devices_grades_parent_idx" ON "app_devices_grades" USING btree ("parent_id");
  CREATE INDEX "app_devices_school_idx" ON "app_devices" USING btree ("school_id");
  CREATE UNIQUE INDEX "app_devices_token_idx" ON "app_devices" USING btree ("token");
  CREATE INDEX "app_devices_updated_at_idx" ON "app_devices" USING btree ("updated_at");
  CREATE INDEX "app_devices_created_at_idx" ON "app_devices" USING btree ("created_at");
  CREATE INDEX "app_alerts_school_idx" ON "app_alerts" USING btree ("school_id");
  CREATE UNIQUE INDEX "app_alerts_key_idx" ON "app_alerts" USING btree ("key");
  CREATE INDEX "app_alerts_announcement_id_idx" ON "app_alerts" USING btree ("announcement_id");
  CREATE INDEX "app_alerts_updated_at_idx" ON "app_alerts" USING btree ("updated_at");
  CREATE INDEX "app_alerts_created_at_idx" ON "app_alerts" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_app_devices_fk" FOREIGN KEY ("app_devices_id") REFERENCES "public"."app_devices"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_app_alerts_fk" FOREIGN KEY ("app_alerts_id") REFERENCES "public"."app_alerts"("id") ON DELETE cascade ON UPDATE no action;
  -- Added by hand: every existing school gets a random app code (src/app-api/code.ts). The
  -- bytes used are the random ones in a v4 UUID. Urgent ones already showing stay quiet when edited.
  UPDATE "schools" AS s SET "app_code" = c.code FROM (
    SELECT r.id, string_agg(substr('ABCDEFGHJKMNPQRSTVWXYZ23456789', get_byte(uuid_send(r.u), b) % 30 + 1, 1), '') AS code
    FROM (SELECT "id", gen_random_uuid() AS u FROM "schools" OFFSET 0) r, unnest(ARRAY[0, 1, 2, 3, 4, 5, 9, 10]) AS b
    GROUP BY r.id
  ) c WHERE s."id" = c.id;
  UPDATE "announcements" SET "alert_phones" = false WHERE "_status" = 'published' AND "style" = 'urgent' AND ("ends_at" IS NULL OR "ends_at" > now());
  UPDATE "_announcements_v" SET "version_alert_phones" = false WHERE "parent_id" IN (SELECT "id" FROM "announcements" WHERE NOT "alert_phones");
  CREATE UNIQUE INDEX "schools_app_code_idx" ON "schools" USING btree ("app_code");
  CREATE INDEX "payload_locked_documents_rels_app_devices_id_idx" ON "payload_locked_documents_rels" USING btree ("app_devices_id");
  CREATE INDEX "payload_locked_documents_rels_app_alerts_id_idx" ON "payload_locked_documents_rels" USING btree ("app_alerts_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "announcements_grades" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_announcements_v_version_grades" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "events_grades" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_events_v_version_grades" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "news_grades" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_news_v_version_grades" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "school_settings_grades_offered" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_school_settings_v_version_grades_offered" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "app_devices_grades" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "app_devices" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "app_alerts" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "announcements_grades" CASCADE;
  DROP TABLE "_announcements_v_version_grades" CASCADE;
  DROP TABLE "events_grades" CASCADE;
  DROP TABLE "_events_v_version_grades" CASCADE;
  DROP TABLE "news_grades" CASCADE;
  DROP TABLE "_news_v_version_grades" CASCADE;
  DROP TABLE "school_settings_grades_offered" CASCADE;
  DROP TABLE "_school_settings_v_version_grades_offered" CASCADE;
  DROP TABLE "app_devices_grades" CASCADE;
  DROP TABLE "app_devices" CASCADE;
  DROP TABLE "app_alerts" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_app_devices_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_app_alerts_fk";
  
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'importCalendars', 'schedulePublish');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'importCalendars', 'schedulePublish');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "schools_app_code_idx";
  DROP INDEX "payload_locked_documents_rels_app_devices_id_idx";
  DROP INDEX "payload_locked_documents_rels_app_alerts_id_idx";
  ALTER TABLE "announcements" DROP COLUMN "hide_from_app";
  ALTER TABLE "announcements" DROP COLUMN "alert_phones";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_hide_from_app";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_alert_phones";
  ALTER TABLE "events" DROP COLUMN "hide_from_app";
  ALTER TABLE "_events_v" DROP COLUMN "version_hide_from_app";
  ALTER TABLE "news" DROP COLUMN "hide_from_app";
  ALTER TABLE "_news_v" DROP COLUMN "version_hide_from_app";
  ALTER TABLE "schools" DROP COLUMN "app_code";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "app_devices_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "app_alerts_id";
  DROP TYPE "public"."enum_announcements_grades";
  DROP TYPE "public"."enum__announcements_v_version_grades";
  DROP TYPE "public"."enum_events_grades";
  DROP TYPE "public"."enum__events_v_version_grades";
  DROP TYPE "public"."enum_news_grades";
  DROP TYPE "public"."enum__news_v_version_grades";
  DROP TYPE "public"."enum_school_settings_grades_offered";
  DROP TYPE "public"."enum__school_settings_v_version_grades_offered";
  DROP TYPE "public"."enum_app_devices_grades";
  DROP TYPE "public"."enum_app_devices_platform";
  DROP TYPE "public"."enum_app_alerts_status";`)
}
