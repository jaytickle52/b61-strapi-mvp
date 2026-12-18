import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_pages_blocks_b61_hero_layout_mode" ADD VALUE 'stage';
  ALTER TYPE "public"."enum_pages_blocks_b61_split_image_shape" ADD VALUE 'screen';
  ALTER TYPE "public"."enum__pages_v_blocks_b61_hero_layout_mode" ADD VALUE 'stage';
  ALTER TYPE "public"."enum__pages_v_blocks_b61_split_image_shape" ADD VALUE 'screen';
  CREATE TABLE "pages_blocks_b61_hero_screens" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"label" varchar,
  	"title" varchar,
  	"tag" varchar
  );
  
  CREATE TABLE "_pages_v_blocks_b61_hero_screens" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"image_id" integer,
  	"label" varchar,
  	"title" varchar,
  	"tag" varchar,
  	"_uuid" varchar
  );
  
  ALTER TABLE "pages_blocks_b61_hero" ADD COLUMN "stage_still" boolean;
  ALTER TABLE "pages_blocks_b61_split" ADD COLUMN "screen_title" varchar;
  ALTER TABLE "pages_blocks_b61_split" ADD COLUMN "screen_tag" varchar;
  ALTER TABLE "pages_blocks_b61_split" ADD COLUMN "screen_tilt" boolean;
  ALTER TABLE "_pages_v_blocks_b61_hero" ADD COLUMN "stage_still" boolean;
  ALTER TABLE "_pages_v_blocks_b61_split" ADD COLUMN "screen_title" varchar;
  ALTER TABLE "_pages_v_blocks_b61_split" ADD COLUMN "screen_tag" varchar;
  ALTER TABLE "_pages_v_blocks_b61_split" ADD COLUMN "screen_tilt" boolean;
  ALTER TABLE "pages_blocks_b61_hero_screens" ADD CONSTRAINT "pages_blocks_b61_hero_screens_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "pages_blocks_b61_hero_screens" ADD CONSTRAINT "pages_blocks_b61_hero_screens_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages_blocks_b61_hero"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_hero_screens" ADD CONSTRAINT "_pages_v_blocks_b61_hero_screens_image_id_media_id_fk" FOREIGN KEY ("image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_blocks_b61_hero_screens" ADD CONSTRAINT "_pages_v_blocks_b61_hero_screens_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v_blocks_b61_hero"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "pages_blocks_b61_hero_screens_order_idx" ON "pages_blocks_b61_hero_screens" USING btree ("_order");
  CREATE INDEX "pages_blocks_b61_hero_screens_parent_id_idx" ON "pages_blocks_b61_hero_screens" USING btree ("_parent_id");
  CREATE INDEX "pages_blocks_b61_hero_screens_image_idx" ON "pages_blocks_b61_hero_screens" USING btree ("image_id");
  CREATE INDEX "_pages_v_blocks_b61_hero_screens_order_idx" ON "_pages_v_blocks_b61_hero_screens" USING btree ("_order");
  CREATE INDEX "_pages_v_blocks_b61_hero_screens_parent_id_idx" ON "_pages_v_blocks_b61_hero_screens" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_blocks_b61_hero_screens_image_idx" ON "_pages_v_blocks_b61_hero_screens" USING btree ("image_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "pages_blocks_b61_hero_screens" CASCADE;
  DROP TABLE "_pages_v_blocks_b61_hero_screens" CASCADE;
  ALTER TABLE "pages_blocks_b61_hero" ALTER COLUMN "layout_mode" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_b61_hero" ALTER COLUMN "layout_mode" SET DEFAULT 'cover'::text;
  DROP TYPE "public"."enum_pages_blocks_b61_hero_layout_mode";
  CREATE TYPE "public"."enum_pages_blocks_b61_hero_layout_mode" AS ENUM('cover', 'band', 'split', 'type');
  ALTER TABLE "pages_blocks_b61_hero" ALTER COLUMN "layout_mode" SET DEFAULT 'cover'::"public"."enum_pages_blocks_b61_hero_layout_mode";
  ALTER TABLE "pages_blocks_b61_hero" ALTER COLUMN "layout_mode" SET DATA TYPE "public"."enum_pages_blocks_b61_hero_layout_mode" USING "layout_mode"::"public"."enum_pages_blocks_b61_hero_layout_mode";
  ALTER TABLE "pages_blocks_b61_split" ALTER COLUMN "image_shape" SET DATA TYPE text;
  ALTER TABLE "pages_blocks_b61_split" ALTER COLUMN "image_shape" SET DEFAULT 'fixed'::text;
  DROP TYPE "public"."enum_pages_blocks_b61_split_image_shape";
  CREATE TYPE "public"."enum_pages_blocks_b61_split_image_shape" AS ENUM('fixed', 'portrait', 'square', 'landscape', 'wide');
  ALTER TABLE "pages_blocks_b61_split" ALTER COLUMN "image_shape" SET DEFAULT 'fixed'::"public"."enum_pages_blocks_b61_split_image_shape";
  ALTER TABLE "pages_blocks_b61_split" ALTER COLUMN "image_shape" SET DATA TYPE "public"."enum_pages_blocks_b61_split_image_shape" USING "image_shape"::"public"."enum_pages_blocks_b61_split_image_shape";
  ALTER TABLE "_pages_v_blocks_b61_hero" ALTER COLUMN "layout_mode" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_b61_hero" ALTER COLUMN "layout_mode" SET DEFAULT 'cover'::text;
  DROP TYPE "public"."enum__pages_v_blocks_b61_hero_layout_mode";
  CREATE TYPE "public"."enum__pages_v_blocks_b61_hero_layout_mode" AS ENUM('cover', 'band', 'split', 'type');
  ALTER TABLE "_pages_v_blocks_b61_hero" ALTER COLUMN "layout_mode" SET DEFAULT 'cover'::"public"."enum__pages_v_blocks_b61_hero_layout_mode";
  ALTER TABLE "_pages_v_blocks_b61_hero" ALTER COLUMN "layout_mode" SET DATA TYPE "public"."enum__pages_v_blocks_b61_hero_layout_mode" USING "layout_mode"::"public"."enum__pages_v_blocks_b61_hero_layout_mode";
  ALTER TABLE "_pages_v_blocks_b61_split" ALTER COLUMN "image_shape" SET DATA TYPE text;
  ALTER TABLE "_pages_v_blocks_b61_split" ALTER COLUMN "image_shape" SET DEFAULT 'fixed'::text;
  DROP TYPE "public"."enum__pages_v_blocks_b61_split_image_shape";
  CREATE TYPE "public"."enum__pages_v_blocks_b61_split_image_shape" AS ENUM('fixed', 'portrait', 'square', 'landscape', 'wide');
  ALTER TABLE "_pages_v_blocks_b61_split" ALTER COLUMN "image_shape" SET DEFAULT 'fixed'::"public"."enum__pages_v_blocks_b61_split_image_shape";
  ALTER TABLE "_pages_v_blocks_b61_split" ALTER COLUMN "image_shape" SET DATA TYPE "public"."enum__pages_v_blocks_b61_split_image_shape" USING "image_shape"::"public"."enum__pages_v_blocks_b61_split_image_shape";
  ALTER TABLE "pages_blocks_b61_hero" DROP COLUMN "stage_still";
  ALTER TABLE "pages_blocks_b61_split" DROP COLUMN "screen_title";
  ALTER TABLE "pages_blocks_b61_split" DROP COLUMN "screen_tag";
  ALTER TABLE "pages_blocks_b61_split" DROP COLUMN "screen_tilt";
  ALTER TABLE "_pages_v_blocks_b61_hero" DROP COLUMN "stage_still";
  ALTER TABLE "_pages_v_blocks_b61_split" DROP COLUMN "screen_title";
  ALTER TABLE "_pages_v_blocks_b61_split" DROP COLUMN "screen_tag";
  ALTER TABLE "_pages_v_blocks_b61_split" DROP COLUMN "screen_tilt";`)
}
