import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_school_settings_parent_links_links_icon" AS ENUM('dollar', 'food', 'check', 'question', 'email', 'phone', 'location', 'calendar', 'clock', 'link', 'star', 'heart', 'book', 'people', 'cross', 'school', 'chat', 'share', 'document', 'pencil', 'mobile', 'bolt', 'eye', 'search', 'grid', 'chart', 'trend', 'upload');
  CREATE TYPE "public"."enum_school_settings_parent_links_links_link_type" AS ENUM('page', 'document', 'url');
  CREATE TYPE "public"."enum__school_settings_v_version_parent_links_links_icon" AS ENUM('dollar', 'food', 'check', 'question', 'email', 'phone', 'location', 'calendar', 'clock', 'link', 'star', 'heart', 'book', 'people', 'cross', 'school', 'chat', 'share', 'document', 'pencil', 'mobile', 'bolt', 'eye', 'search', 'grid', 'chart', 'trend', 'upload');
  CREATE TYPE "public"."enum__school_settings_v_version_parent_links_links_link_type" AS ENUM('page', 'document', 'url');
  CREATE TABLE "school_settings_parent_links_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"icon" "enum_school_settings_parent_links_links_icon" DEFAULT 'document',
  	"description" varchar,
  	"link_type" "enum_school_settings_parent_links_links_link_type" DEFAULT 'page',
  	"link_page_id" integer,
  	"link_document_id" integer,
  	"link_url" varchar
  );
  
  CREATE TABLE "school_settings_parent_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"heading" varchar
  );
  
  CREATE TABLE "_school_settings_v_version_parent_links_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"icon" "enum__school_settings_v_version_parent_links_links_icon" DEFAULT 'document',
  	"description" varchar,
  	"link_type" "enum__school_settings_v_version_parent_links_links_link_type" DEFAULT 'page',
  	"link_page_id" integer,
  	"link_document_id" integer,
  	"link_url" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_school_settings_v_version_parent_links" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"heading" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "school_settings_parent_links_links" ADD CONSTRAINT "school_settings_parent_links_links_link_page_id_pages_id_fk" FOREIGN KEY ("link_page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "school_settings_parent_links_links" ADD CONSTRAINT "school_settings_parent_links_links_link_document_id_documents_id_fk" FOREIGN KEY ("link_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "school_settings_parent_links_links" ADD CONSTRAINT "school_settings_parent_links_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."school_settings_parent_links"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "school_settings_parent_links" ADD CONSTRAINT "school_settings_parent_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."school_settings"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_school_settings_v_version_parent_links_links" ADD CONSTRAINT "_school_settings_v_version_parent_links_links_link_page_id_pages_id_fk" FOREIGN KEY ("link_page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_school_settings_v_version_parent_links_links" ADD CONSTRAINT "_school_settings_v_version_parent_links_links_link_document_id_documents_id_fk" FOREIGN KEY ("link_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_school_settings_v_version_parent_links_links" ADD CONSTRAINT "_school_settings_v_version_parent_links_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_school_settings_v_version_parent_links"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_school_settings_v_version_parent_links" ADD CONSTRAINT "_school_settings_v_version_parent_links_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_school_settings_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "school_settings_parent_links_links_order_idx" ON "school_settings_parent_links_links" USING btree ("_order");
  CREATE INDEX "school_settings_parent_links_links_parent_id_idx" ON "school_settings_parent_links_links" USING btree ("_parent_id");
  CREATE INDEX "school_settings_parent_links_links_link_link_page_idx" ON "school_settings_parent_links_links" USING btree ("link_page_id");
  CREATE INDEX "school_settings_parent_links_links_link_link_document_idx" ON "school_settings_parent_links_links" USING btree ("link_document_id");
  CREATE INDEX "school_settings_parent_links_order_idx" ON "school_settings_parent_links" USING btree ("_order");
  CREATE INDEX "school_settings_parent_links_parent_id_idx" ON "school_settings_parent_links" USING btree ("_parent_id");
  CREATE INDEX "_school_settings_v_version_parent_links_links_order_idx" ON "_school_settings_v_version_parent_links_links" USING btree ("_order");
  CREATE INDEX "_school_settings_v_version_parent_links_links_parent_id_idx" ON "_school_settings_v_version_parent_links_links" USING btree ("_parent_id");
  CREATE INDEX "_school_settings_v_version_parent_links_links_link_link__idx" ON "_school_settings_v_version_parent_links_links" USING btree ("link_page_id");
  CREATE INDEX "_school_settings_v_version_parent_links_links_link_lin_1_idx" ON "_school_settings_v_version_parent_links_links" USING btree ("link_document_id");
  CREATE INDEX "_school_settings_v_version_parent_links_order_idx" ON "_school_settings_v_version_parent_links" USING btree ("_order");
  CREATE INDEX "_school_settings_v_version_parent_links_parent_id_idx" ON "_school_settings_v_version_parent_links" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "school_settings_parent_links_links" CASCADE;
  DROP TABLE "school_settings_parent_links" CASCADE;
  DROP TABLE "_school_settings_v_version_parent_links_links" CASCADE;
  DROP TABLE "_school_settings_v_version_parent_links" CASCADE;
  DROP TYPE "public"."enum_school_settings_parent_links_links_icon";
  DROP TYPE "public"."enum_school_settings_parent_links_links_link_type";
  DROP TYPE "public"."enum__school_settings_v_version_parent_links_links_icon";
  DROP TYPE "public"."enum__school_settings_v_version_parent_links_links_link_type";`)
}
