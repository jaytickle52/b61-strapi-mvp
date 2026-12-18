import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_b61_divider_swoop_shape" AS ENUM('gentle', 'rolling');
  CREATE TYPE "public"."enum_pages_blocks_b61_divider_swoop_height" AS ENUM('short', 'medium', 'tall');
  CREATE TYPE "public"."enum_pages_blocks_b61_divider_swoop_from" AS ENUM('page', 'white', 'soft', 'dark', 'accent');
  CREATE TYPE "public"."enum_pages_blocks_b61_divider_swoop_into" AS ENUM('page', 'white', 'soft', 'dark', 'accent', 'footer');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_divider_swoop_shape" AS ENUM('gentle', 'rolling');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_divider_swoop_height" AS ENUM('short', 'medium', 'tall');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_divider_swoop_from" AS ENUM('page', 'white', 'soft', 'dark', 'accent');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_divider_swoop_into" AS ENUM('page', 'white', 'soft', 'dark', 'accent', 'footer');
  CREATE TYPE "public"."enum_school_settings_menu_feature_style" AS ENUM('photo', 'dark');
  CREATE TYPE "public"."enum__school_settings_v_version_menu_feature_style" AS ENUM('photo', 'dark');
  ALTER TYPE "public"."enum_pages_blocks_b61_divider_line_style" ADD VALUE 'swoop';
  ALTER TYPE "public"."enum__pages_v_blocks_b61_divider_line_style" ADD VALUE 'swoop';
  ALTER TABLE "pages_blocks_b61_split" ADD COLUMN "dots" boolean;
  ALTER TABLE "pages_blocks_b61_cta" ADD COLUMN "dots" boolean;
  ALTER TABLE "pages_blocks_b61_divider" ADD COLUMN "swoop_shape" "enum_pages_blocks_b61_divider_swoop_shape" DEFAULT 'gentle';
  ALTER TABLE "pages_blocks_b61_divider" ADD COLUMN "swoop_height" "enum_pages_blocks_b61_divider_swoop_height" DEFAULT 'medium';
  ALTER TABLE "pages_blocks_b61_divider" ADD COLUMN "swoop_from" "enum_pages_blocks_b61_divider_swoop_from" DEFAULT 'page';
  ALTER TABLE "pages_blocks_b61_divider" ADD COLUMN "swoop_into" "enum_pages_blocks_b61_divider_swoop_into" DEFAULT 'white';
  ALTER TABLE "pages_blocks_b61_section" ADD COLUMN "dots" boolean;
  ALTER TABLE "_pages_v_blocks_b61_split" ADD COLUMN "dots" boolean;
  ALTER TABLE "_pages_v_blocks_b61_cta" ADD COLUMN "dots" boolean;
  ALTER TABLE "_pages_v_blocks_b61_divider" ADD COLUMN "swoop_shape" "enum__pages_v_blocks_b61_divider_swoop_shape" DEFAULT 'gentle';
  ALTER TABLE "_pages_v_blocks_b61_divider" ADD COLUMN "swoop_height" "enum__pages_v_blocks_b61_divider_swoop_height" DEFAULT 'medium';
  ALTER TABLE "_pages_v_blocks_b61_divider" ADD COLUMN "swoop_from" "enum__pages_v_blocks_b61_divider_swoop_from" DEFAULT 'page';
  ALTER TABLE "_pages_v_blocks_b61_divider" ADD COLUMN "swoop_into" "enum__pages_v_blocks_b61_divider_swoop_into" DEFAULT 'white';
  ALTER TABLE "_pages_v_blocks_b61_section" ADD COLUMN "dots" boolean;
  ALTER TABLE "school_settings_menu_columns_links" ADD COLUMN "icon_id" integer;
  ALTER TABLE "school_settings_menu" ADD COLUMN "feature_style" "enum_school_settings_menu_feature_style" DEFAULT 'photo';
  ALTER TABLE "school_settings_menu" ADD COLUMN "feature_eyebrow" varchar;
  ALTER TABLE "school_settings_menu" ADD COLUMN "feature_button_label" varchar;
  ALTER TABLE "_school_settings_v_version_menu_columns_links" ADD COLUMN "icon_id" integer;
  ALTER TABLE "_school_settings_v_version_menu" ADD COLUMN "feature_style" "enum__school_settings_v_version_menu_feature_style" DEFAULT 'photo';
  ALTER TABLE "_school_settings_v_version_menu" ADD COLUMN "feature_eyebrow" varchar;
  ALTER TABLE "_school_settings_v_version_menu" ADD COLUMN "feature_button_label" varchar;
  ALTER TABLE "school_settings_menu_columns_links" ADD CONSTRAINT "school_settings_menu_columns_links_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_school_settings_v_version_menu_columns_links" ADD CONSTRAINT "_school_settings_v_version_menu_columns_links_icon_id_media_id_fk" FOREIGN KEY ("icon_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "school_settings_menu_columns_links_icon_idx" ON "school_settings_menu_columns_links" USING btree ("icon_id");
  CREATE INDEX "_school_settings_v_version_menu_columns_links_icon_idx" ON "_school_settings_v_version_menu_columns_links" USING btree ("icon_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "school_settings_menu_columns_links" DROP CONSTRAINT "school_settings_menu_columns_links_icon_id_media_id_fk";
  
  ALTER TABLE "_school_settings_v_version_menu_columns_links" DROP CONSTRAINT "_school_settings_v_version_menu_columns_links_icon_id_media_id_fk";
  
  ALTER TABLE "pages_blocks_b61_divider" ALTER COLUMN "line_style" SET DATA TYPE text;
  UPDATE "pages_blocks_b61_divider" SET "line_style" = 'rule' WHERE "line_style" = 'swoop';
  ALTER TABLE "pages_blocks_b61_divider" ALTER COLUMN "line_style" SET DEFAULT 'rule'::text;
  DROP TYPE "public"."enum_pages_blocks_b61_divider_line_style";
  CREATE TYPE "public"."enum_pages_blocks_b61_divider_line_style" AS ENUM('rule', 'ornament');
  ALTER TABLE "pages_blocks_b61_divider" ALTER COLUMN "line_style" SET DEFAULT 'rule'::"public"."enum_pages_blocks_b61_divider_line_style";
  ALTER TABLE "pages_blocks_b61_divider" ALTER COLUMN "line_style" SET DATA TYPE "public"."enum_pages_blocks_b61_divider_line_style" USING "line_style"::"public"."enum_pages_blocks_b61_divider_line_style";
  ALTER TABLE "_pages_v_blocks_b61_divider" ALTER COLUMN "line_style" SET DATA TYPE text;
  UPDATE "_pages_v_blocks_b61_divider" SET "line_style" = 'rule' WHERE "line_style" = 'swoop';
  ALTER TABLE "_pages_v_blocks_b61_divider" ALTER COLUMN "line_style" SET DEFAULT 'rule'::text;
  DROP TYPE "public"."enum__pages_v_blocks_b61_divider_line_style";
  CREATE TYPE "public"."enum__pages_v_blocks_b61_divider_line_style" AS ENUM('rule', 'ornament');
  ALTER TABLE "_pages_v_blocks_b61_divider" ALTER COLUMN "line_style" SET DEFAULT 'rule'::"public"."enum__pages_v_blocks_b61_divider_line_style";
  ALTER TABLE "_pages_v_blocks_b61_divider" ALTER COLUMN "line_style" SET DATA TYPE "public"."enum__pages_v_blocks_b61_divider_line_style" USING "line_style"::"public"."enum__pages_v_blocks_b61_divider_line_style";
  DROP INDEX "school_settings_menu_columns_links_icon_idx";
  DROP INDEX "_school_settings_v_version_menu_columns_links_icon_idx";
  ALTER TABLE "pages_blocks_b61_split" DROP COLUMN "dots";
  ALTER TABLE "pages_blocks_b61_cta" DROP COLUMN "dots";
  ALTER TABLE "pages_blocks_b61_divider" DROP COLUMN "swoop_shape";
  ALTER TABLE "pages_blocks_b61_divider" DROP COLUMN "swoop_height";
  ALTER TABLE "pages_blocks_b61_divider" DROP COLUMN "swoop_from";
  ALTER TABLE "pages_blocks_b61_divider" DROP COLUMN "swoop_into";
  ALTER TABLE "pages_blocks_b61_section" DROP COLUMN "dots";
  ALTER TABLE "_pages_v_blocks_b61_split" DROP COLUMN "dots";
  ALTER TABLE "_pages_v_blocks_b61_cta" DROP COLUMN "dots";
  ALTER TABLE "_pages_v_blocks_b61_divider" DROP COLUMN "swoop_shape";
  ALTER TABLE "_pages_v_blocks_b61_divider" DROP COLUMN "swoop_height";
  ALTER TABLE "_pages_v_blocks_b61_divider" DROP COLUMN "swoop_from";
  ALTER TABLE "_pages_v_blocks_b61_divider" DROP COLUMN "swoop_into";
  ALTER TABLE "_pages_v_blocks_b61_section" DROP COLUMN "dots";
  ALTER TABLE "school_settings_menu_columns_links" DROP COLUMN "icon_id";
  ALTER TABLE "school_settings_menu" DROP COLUMN "feature_style";
  ALTER TABLE "school_settings_menu" DROP COLUMN "feature_eyebrow";
  ALTER TABLE "school_settings_menu" DROP COLUMN "feature_button_label";
  ALTER TABLE "_school_settings_v_version_menu_columns_links" DROP COLUMN "icon_id";
  ALTER TABLE "_school_settings_v_version_menu" DROP COLUMN "feature_style";
  ALTER TABLE "_school_settings_v_version_menu" DROP COLUMN "feature_eyebrow";
  ALTER TABLE "_school_settings_v_version_menu" DROP COLUMN "feature_button_label";
  DROP TYPE "public"."enum_pages_blocks_b61_divider_swoop_shape";
  DROP TYPE "public"."enum_pages_blocks_b61_divider_swoop_height";
  DROP TYPE "public"."enum_pages_blocks_b61_divider_swoop_from";
  DROP TYPE "public"."enum_pages_blocks_b61_divider_swoop_into";
  DROP TYPE "public"."enum__pages_v_blocks_b61_divider_swoop_shape";
  DROP TYPE "public"."enum__pages_v_blocks_b61_divider_swoop_height";
  DROP TYPE "public"."enum__pages_v_blocks_b61_divider_swoop_from";
  DROP TYPE "public"."enum__pages_v_blocks_b61_divider_swoop_into";
  DROP TYPE "public"."enum_school_settings_menu_feature_style";
  DROP TYPE "public"."enum__school_settings_v_version_menu_feature_style";`)
}
