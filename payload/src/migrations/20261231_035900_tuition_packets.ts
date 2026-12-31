import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_b61_tuition_buttons_variant" AS ENUM('primary', 'secondary', 'light', 'link');
  CREATE TYPE "public"."enum_pages_blocks_b61_tuition_buttons_action" AS ENUM('link', 'video');
  CREATE TYPE "public"."enum_pages_blocks_b61_tuition_buttons_link_type" AS ENUM('page', 'document', 'url');
  CREATE TYPE "public"."enum_pages_blocks_b61_tuition_heading_level" AS ENUM('auto', 'h2', 'h3', 'h4');
  CREATE TYPE "public"."enum_pages_blocks_b61_tuition_pad_top" AS ENUM('normal', 'tight', 'none');
  CREATE TYPE "public"."enum_pages_blocks_b61_tuition_pad_bottom" AS ENUM('normal', 'tight', 'none');
  CREATE TYPE "public"."enum_pages_blocks_b61_tuition_surface" AS ENUM('none', 'soft', 'dark', 'accent');
  CREATE TYPE "public"."enum_pages_blocks_b61_tuition_eyebrow_rule" AS ENUM('site', 'none', 'leading', 'trailing', 'both');
  CREATE TYPE "public"."enum_pages_blocks_b61_tuition_entrance" AS ENUM('on', 'off');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_tuition_buttons_variant" AS ENUM('primary', 'secondary', 'light', 'link');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_tuition_buttons_action" AS ENUM('link', 'video');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_tuition_buttons_link_type" AS ENUM('page', 'document', 'url');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_tuition_heading_level" AS ENUM('auto', 'h2', 'h3', 'h4');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_tuition_pad_top" AS ENUM('normal', 'tight', 'none');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_tuition_pad_bottom" AS ENUM('normal', 'tight', 'none');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_tuition_surface" AS ENUM('none', 'soft', 'dark', 'accent');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_tuition_eyebrow_rule" AS ENUM('site', 'none', 'leading', 'trailing', 'both');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_tuition_entrance" AS ENUM('on', 'off');
  CREATE TABLE "pages_blocks_b61_tuition_grades" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"amount" numeric,
  	"detail" varchar
  );
  
  CREATE TABLE "pages_blocks_b61_tuition_fees" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"amount" numeric,
  	"detail" varchar
  );
  
  CREATE TABLE "pages_blocks_b61_tuition_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"variant" "enum_pages_blocks_b61_tuition_buttons_variant" DEFAULT 'primary',
  	"action" "enum_pages_blocks_b61_tuition_buttons_action" DEFAULT 'link',
  	"link_type" "enum_pages_blocks_b61_tuition_buttons_link_type" DEFAULT 'page',
  	"link_page_id" integer,
  	"link_document_id" integer,
  	"link_url" varchar,
  	"video" varchar,
  	"full_width" boolean
  );
  
  CREATE TABLE "pages_blocks_b61_tuition" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" jsonb,
  	"intro" jsonb,
  	"heading_level" "enum_pages_blocks_b61_tuition_heading_level" DEFAULT 'auto',
  	"payments" numeric,
  	"second_child" numeric,
  	"third_child" numeric,
  	"estimator" boolean DEFAULT true,
  	"pad_top" "enum_pages_blocks_b61_tuition_pad_top" DEFAULT 'normal',
  	"pad_bottom" "enum_pages_blocks_b61_tuition_pad_bottom" DEFAULT 'normal',
  	"surface" "enum_pages_blocks_b61_tuition_surface" DEFAULT 'none',
  	"eyebrow_rule" "enum_pages_blocks_b61_tuition_eyebrow_rule" DEFAULT 'site',
  	"entrance" "enum_pages_blocks_b61_tuition_entrance" DEFAULT 'on',
  	"anchor" varchar,
  	"css_class" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_b61_tuition_grades" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"amount" numeric,
  	"detail" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_b61_tuition_fees" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"amount" numeric,
  	"detail" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_b61_tuition_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"variant" "enum__pages_v_blocks_b61_tuition_buttons_variant" DEFAULT 'primary',
  	"action" "enum__pages_v_blocks_b61_tuition_buttons_action" DEFAULT 'link',
  	"link_type" "enum__pages_v_blocks_b61_tuition_buttons_link_type" DEFAULT 'page',
  	"link_page_id" integer,
  	"link_document_id" integer,
  	"link_url" varchar,
  	"video" varchar,
  	"full_width" boolean,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_b61_tuition" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" jsonb,
  	"intro" jsonb,
  	"heading_level" "enum__pages_v_blocks_b61_tuition_heading_level" DEFAULT 'auto',
  	"payments" numeric,
  	"second_child" numeric,
  	"third_child" numeric,
  	"estimator" boolean DEFAULT true,
  	"pad_top" "enum__pages_v_blocks_b61_tuition_pad_top" DEFAULT 'normal',
  	"pad_bottom" "enum__pages_v_blocks_b61_tuition_pad_bottom" DEFAULT 'normal',
  	"surface" "enum__pages_v_blocks_b61_tuition_surface" DEFAULT 'none',
  	"eyebrow_rule" "enum__pages_v_blocks_b61_tuition_eyebrow_rule" DEFAULT 'site',
  	"entrance" "enum__pages_v_blocks_b61_tuition_entrance" DEFAULT 'on',
  	"anchor" varchar,
  	"css_class" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "pages" ADD COLUMN "is_packet" boolean DEFAULT false;
  ALTER TABLE "_pages_v" ADD COLUMN "version_is_packet" boolean DEFAULT false;
  ALTER TABLE "pages_blocks_b61_tuition_grades" ADD CONSTRAINT "pages_blocks_b61_tuition_grades_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_b61_tuition"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_tuition_fees" ADD CONSTRAINT "pages_blocks_b61_tuition_fees_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_b61_tuition"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_tuition_buttons" ADD CONSTRAINT "pages_blocks_b61_tuition_buttons_link_page_id_pages_id_fk" FOREIGN KEY ("link_page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_tuition_buttons" ADD CONSTRAINT "pages_blocks_b61_tuition_buttons_link_document_id_documents_id_fk" FOREIGN KEY ("link_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_tuition_buttons" ADD CONSTRAINT "pages_blocks_b61_tuition_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_b61_tuition"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_tuition" ADD CONSTRAINT "pages_blocks_b61_tuition_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_tuition_grades" ADD CONSTRAINT "_pages_v_blocks_b61_tuition_grades_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_b61_tuition"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_tuition_fees" ADD CONSTRAINT "_pages_v_blocks_b61_tuition_fees_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_b61_tuition"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_tuition_buttons" ADD CONSTRAINT "_pages_v_blocks_b61_tuition_buttons_link_page_id_pages_id_fk" FOREIGN KEY ("link_page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_tuition_buttons" ADD CONSTRAINT "_pages_v_blocks_b61_tuition_buttons_link_document_id_documents_id_fk" FOREIGN KEY ("link_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_tuition_buttons" ADD CONSTRAINT "_pages_v_blocks_b61_tuition_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_b61_tuition"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_tuition" ADD CONSTRAINT "_pages_v_blocks_b61_tuition_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_b61_tuition_grades_order_idx" ON "pages_blocks_b61_tuition_grades" USING btree ("_order");
  CREATE INDEX "pages_blocks_b61_tuition_grades_parent_id_idx" ON "pages_blocks_b61_tuition_grades" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_b61_tuition_fees_order_idx" ON "pages_blocks_b61_tuition_fees" USING btree ("_order");
  CREATE INDEX "pages_blocks_b61_tuition_fees_parent_id_idx" ON "pages_blocks_b61_tuition_fees" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_b61_tuition_buttons_order_idx" ON "pages_blocks_b61_tuition_buttons" USING btree ("_order");
  CREATE INDEX "pages_blocks_b61_tuition_buttons_parent_id_idx" ON "pages_blocks_b61_tuition_buttons" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_b61_tuition_buttons_link_link_page_idx" ON "pages_blocks_b61_tuition_buttons" USING btree ("link_page_id");
  CREATE INDEX "pages_blocks_b61_tuition_buttons_link_link_document_idx" ON "pages_blocks_b61_tuition_buttons" USING btree ("link_document_id");
  CREATE INDEX "pages_blocks_b61_tuition_order_idx" ON "pages_blocks_b61_tuition" USING btree ("_order");
  CREATE INDEX "pages_blocks_b61_tuition_parent_id_idx" ON "pages_blocks_b61_tuition" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_b61_tuition_path_idx" ON "pages_blocks_b61_tuition" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_b61_tuition_grades_order_idx" ON "_pages_v_blocks_b61_tuition_grades" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_b61_tuition_grades_parent_id_idx" ON "_pages_v_blocks_b61_tuition_grades" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_b61_tuition_fees_order_idx" ON "_pages_v_blocks_b61_tuition_fees" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_b61_tuition_fees_parent_id_idx" ON "_pages_v_blocks_b61_tuition_fees" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_b61_tuition_buttons_order_idx" ON "_pages_v_blocks_b61_tuition_buttons" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_b61_tuition_buttons_parent_id_idx" ON "_pages_v_blocks_b61_tuition_buttons" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_b61_tuition_buttons_link_link_page_idx" ON "_pages_v_blocks_b61_tuition_buttons" USING btree ("link_page_id");
  CREATE INDEX "_pages_v_blocks_b61_tuition_buttons_link_link_document_idx" ON "_pages_v_blocks_b61_tuition_buttons" USING btree ("link_document_id");
  CREATE INDEX "_pages_v_blocks_b61_tuition_order_idx" ON "_pages_v_blocks_b61_tuition" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_b61_tuition_parent_id_idx" ON "_pages_v_blocks_b61_tuition" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_b61_tuition_path_idx" ON "_pages_v_blocks_b61_tuition" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_b61_tuition_grades" CASCADE;
  DROP TABLE "pages_blocks_b61_tuition_fees" CASCADE;
  DROP TABLE "pages_blocks_b61_tuition_buttons" CASCADE;
  DROP TABLE "pages_blocks_b61_tuition" CASCADE;
  DROP TABLE "_pages_v_blocks_b61_tuition_grades" CASCADE;
  DROP TABLE "_pages_v_blocks_b61_tuition_fees" CASCADE;
  DROP TABLE "_pages_v_blocks_b61_tuition_buttons" CASCADE;
  DROP TABLE "_pages_v_blocks_b61_tuition" CASCADE;
  ALTER TABLE "pages" DROP COLUMN "is_packet";
  ALTER TABLE "_pages_v" DROP COLUMN "version_is_packet";
  DROP TYPE "public"."enum_pages_blocks_b61_tuition_buttons_variant";
  DROP TYPE "public"."enum_pages_blocks_b61_tuition_buttons_action";
  DROP TYPE "public"."enum_pages_blocks_b61_tuition_buttons_link_type";
  DROP TYPE "public"."enum_pages_blocks_b61_tuition_heading_level";
  DROP TYPE "public"."enum_pages_blocks_b61_tuition_pad_top";
  DROP TYPE "public"."enum_pages_blocks_b61_tuition_pad_bottom";
  DROP TYPE "public"."enum_pages_blocks_b61_tuition_surface";
  DROP TYPE "public"."enum_pages_blocks_b61_tuition_eyebrow_rule";
  DROP TYPE "public"."enum_pages_blocks_b61_tuition_entrance";
  DROP TYPE "public"."enum__pages_v_blocks_b61_tuition_buttons_variant";
  DROP TYPE "public"."enum__pages_v_blocks_b61_tuition_buttons_action";
  DROP TYPE "public"."enum__pages_v_blocks_b61_tuition_buttons_link_type";
  DROP TYPE "public"."enum__pages_v_blocks_b61_tuition_heading_level";
  DROP TYPE "public"."enum__pages_v_blocks_b61_tuition_pad_top";
  DROP TYPE "public"."enum__pages_v_blocks_b61_tuition_pad_bottom";
  DROP TYPE "public"."enum__pages_v_blocks_b61_tuition_surface";
  DROP TYPE "public"."enum__pages_v_blocks_b61_tuition_eyebrow_rule";
  DROP TYPE "public"."enum__pages_v_blocks_b61_tuition_entrance";`)
}
