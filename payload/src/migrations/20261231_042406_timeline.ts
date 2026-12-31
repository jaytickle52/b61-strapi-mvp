import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_b61_timeline_buttons_variant" AS ENUM('primary', 'secondary', 'light', 'link');
  CREATE TYPE "public"."enum_pages_blocks_b61_timeline_buttons_action" AS ENUM('link', 'video');
  CREATE TYPE "public"."enum_pages_blocks_b61_timeline_buttons_link_type" AS ENUM('page', 'document', 'url');
  CREATE TYPE "public"."enum_pages_blocks_b61_timeline_heading_level" AS ENUM('auto', 'h2', 'h3', 'h4');
  CREATE TYPE "public"."enum_pages_blocks_b61_timeline_look" AS ENUM('list', 'photos');
  CREATE TYPE "public"."enum_pages_blocks_b61_timeline_pad_top" AS ENUM('normal', 'tight', 'none');
  CREATE TYPE "public"."enum_pages_blocks_b61_timeline_pad_bottom" AS ENUM('normal', 'tight', 'none');
  CREATE TYPE "public"."enum_pages_blocks_b61_timeline_surface" AS ENUM('none', 'soft', 'dark', 'accent');
  CREATE TYPE "public"."enum_pages_blocks_b61_timeline_eyebrow_rule" AS ENUM('site', 'none', 'leading', 'trailing', 'both');
  CREATE TYPE "public"."enum_pages_blocks_b61_timeline_entrance" AS ENUM('on', 'off');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_buttons_variant" AS ENUM('primary', 'secondary', 'light', 'link');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_buttons_action" AS ENUM('link', 'video');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_buttons_link_type" AS ENUM('page', 'document', 'url');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_heading_level" AS ENUM('auto', 'h2', 'h3', 'h4');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_look" AS ENUM('list', 'photos');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_pad_top" AS ENUM('normal', 'tight', 'none');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_pad_bottom" AS ENUM('normal', 'tight', 'none');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_surface" AS ENUM('none', 'soft', 'dark', 'accent');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_eyebrow_rule" AS ENUM('site', 'none', 'leading', 'trailing', 'both');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_timeline_entrance" AS ENUM('on', 'off');
  CREATE TABLE "pages_blocks_b61_timeline_moments" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"marker" varchar,
  	"title" varchar,
  	"text" varchar,
  	"image_id" integer
  );
  
  CREATE TABLE "pages_blocks_b61_timeline_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"variant" "enum_pages_blocks_b61_timeline_buttons_variant" DEFAULT 'primary',
  	"action" "enum_pages_blocks_b61_timeline_buttons_action" DEFAULT 'link',
  	"link_type" "enum_pages_blocks_b61_timeline_buttons_link_type" DEFAULT 'page',
  	"link_page_id" integer,
  	"link_document_id" integer,
  	"link_url" varchar,
  	"video" varchar,
  	"full_width" boolean
  );
  
  CREATE TABLE "pages_blocks_b61_timeline" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" jsonb,
  	"intro" jsonb,
  	"heading_level" "enum_pages_blocks_b61_timeline_heading_level" DEFAULT 'auto',
  	"look" "enum_pages_blocks_b61_timeline_look" DEFAULT 'list',
  	"pad_top" "enum_pages_blocks_b61_timeline_pad_top" DEFAULT 'normal',
  	"pad_bottom" "enum_pages_blocks_b61_timeline_pad_bottom" DEFAULT 'normal',
  	"surface" "enum_pages_blocks_b61_timeline_surface" DEFAULT 'none',
  	"eyebrow_rule" "enum_pages_blocks_b61_timeline_eyebrow_rule" DEFAULT 'site',
  	"entrance" "enum_pages_blocks_b61_timeline_entrance" DEFAULT 'on',
  	"anchor" varchar,
  	"css_class" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_b61_timeline_moments" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"marker" varchar,
  	"title" varchar,
  	"text" varchar,
  	"image_id" integer,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_b61_timeline_buttons" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar,
  	"variant" "enum__pages_v_blocks_b61_timeline_buttons_variant" DEFAULT 'primary',
  	"action" "enum__pages_v_blocks_b61_timeline_buttons_action" DEFAULT 'link',
  	"link_type" "enum__pages_v_blocks_b61_timeline_buttons_link_type" DEFAULT 'page',
  	"link_page_id" integer,
  	"link_document_id" integer,
  	"link_url" varchar,
  	"video" varchar,
  	"full_width" boolean,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_b61_timeline" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"eyebrow" varchar,
  	"heading" jsonb,
  	"intro" jsonb,
  	"heading_level" "enum__pages_v_blocks_b61_timeline_heading_level" DEFAULT 'auto',
  	"look" "enum__pages_v_blocks_b61_timeline_look" DEFAULT 'list',
  	"pad_top" "enum__pages_v_blocks_b61_timeline_pad_top" DEFAULT 'normal',
  	"pad_bottom" "enum__pages_v_blocks_b61_timeline_pad_bottom" DEFAULT 'normal',
  	"surface" "enum__pages_v_blocks_b61_timeline_surface" DEFAULT 'none',
  	"eyebrow_rule" "enum__pages_v_blocks_b61_timeline_eyebrow_rule" DEFAULT 'site',
  	"entrance" "enum__pages_v_blocks_b61_timeline_entrance" DEFAULT 'on',
  	"anchor" varchar,
  	"css_class" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  ALTER TABLE "pages_blocks_b61_timeline_moments" ADD CONSTRAINT "pages_blocks_b61_timeline_moments_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_timeline_moments" ADD CONSTRAINT "pages_blocks_b61_timeline_moments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_b61_timeline"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_timeline_buttons" ADD CONSTRAINT "pages_blocks_b61_timeline_buttons_link_page_id_pages_id_fk" FOREIGN KEY ("link_page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_timeline_buttons" ADD CONSTRAINT "pages_blocks_b61_timeline_buttons_link_document_id_documents_id_fk" FOREIGN KEY ("link_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_timeline_buttons" ADD CONSTRAINT "pages_blocks_b61_timeline_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_b61_timeline"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_timeline" ADD CONSTRAINT "pages_blocks_b61_timeline_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_timeline_moments" ADD CONSTRAINT "_pages_v_blocks_b61_timeline_moments_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_timeline_moments" ADD CONSTRAINT "_pages_v_blocks_b61_timeline_moments_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_b61_timeline"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_timeline_buttons" ADD CONSTRAINT "_pages_v_blocks_b61_timeline_buttons_link_page_id_pages_id_fk" FOREIGN KEY ("link_page_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_timeline_buttons" ADD CONSTRAINT "_pages_v_blocks_b61_timeline_buttons_link_document_id_documents_id_fk" FOREIGN KEY ("link_document_id") REFERENCES "public"."documents"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_timeline_buttons" ADD CONSTRAINT "_pages_v_blocks_b61_timeline_buttons_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_b61_timeline"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_timeline" ADD CONSTRAINT "_pages_v_blocks_b61_timeline_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_b61_timeline_moments_order_idx" ON "pages_blocks_b61_timeline_moments" USING btree ("_order");
  CREATE INDEX "pages_blocks_b61_timeline_moments_parent_id_idx" ON "pages_blocks_b61_timeline_moments" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_b61_timeline_moments_image_idx" ON "pages_blocks_b61_timeline_moments" USING btree ("image_id");
  CREATE INDEX "pages_blocks_b61_timeline_buttons_order_idx" ON "pages_blocks_b61_timeline_buttons" USING btree ("_order");
  CREATE INDEX "pages_blocks_b61_timeline_buttons_parent_id_idx" ON "pages_blocks_b61_timeline_buttons" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_b61_timeline_buttons_link_link_page_idx" ON "pages_blocks_b61_timeline_buttons" USING btree ("link_page_id");
  CREATE INDEX "pages_blocks_b61_timeline_buttons_link_link_document_idx" ON "pages_blocks_b61_timeline_buttons" USING btree ("link_document_id");
  CREATE INDEX "pages_blocks_b61_timeline_order_idx" ON "pages_blocks_b61_timeline" USING btree ("_order");
  CREATE INDEX "pages_blocks_b61_timeline_parent_id_idx" ON "pages_blocks_b61_timeline" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_b61_timeline_path_idx" ON "pages_blocks_b61_timeline" USING btree ("_path");
  CREATE INDEX "_pages_v_blocks_b61_timeline_moments_order_idx" ON "_pages_v_blocks_b61_timeline_moments" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_b61_timeline_moments_parent_id_idx" ON "_pages_v_blocks_b61_timeline_moments" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_b61_timeline_moments_image_idx" ON "_pages_v_blocks_b61_timeline_moments" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_b61_timeline_buttons_order_idx" ON "_pages_v_blocks_b61_timeline_buttons" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_b61_timeline_buttons_parent_id_idx" ON "_pages_v_blocks_b61_timeline_buttons" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_b61_timeline_buttons_link_link_page_idx" ON "_pages_v_blocks_b61_timeline_buttons" USING btree ("link_page_id");
  CREATE INDEX "_pages_v_blocks_b61_timeline_buttons_link_link_document_idx" ON "_pages_v_blocks_b61_timeline_buttons" USING btree ("link_document_id");
  CREATE INDEX "_pages_v_blocks_b61_timeline_order_idx" ON "_pages_v_blocks_b61_timeline" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_b61_timeline_parent_id_idx" ON "_pages_v_blocks_b61_timeline" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_b61_timeline_path_idx" ON "_pages_v_blocks_b61_timeline" USING btree ("_path");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_b61_timeline_moments" CASCADE;
  DROP TABLE "pages_blocks_b61_timeline_buttons" CASCADE;
  DROP TABLE "pages_blocks_b61_timeline" CASCADE;
  DROP TABLE "_pages_v_blocks_b61_timeline_moments" CASCADE;
  DROP TABLE "_pages_v_blocks_b61_timeline_buttons" CASCADE;
  DROP TABLE "_pages_v_blocks_b61_timeline" CASCADE;
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_buttons_variant";
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_buttons_action";
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_buttons_link_type";
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_heading_level";
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_look";
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_pad_top";
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_pad_bottom";
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_surface";
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_eyebrow_rule";
  DROP TYPE "public"."enum_pages_blocks_b61_timeline_entrance";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_buttons_variant";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_buttons_action";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_buttons_link_type";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_heading_level";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_look";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_pad_top";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_pad_bottom";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_surface";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_eyebrow_rule";
  DROP TYPE "public"."enum__pages_v_blocks_b61_timeline_entrance";`)
}
