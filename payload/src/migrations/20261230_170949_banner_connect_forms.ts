import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_pages_blocks_b61_form_source" AS ENUM('website', 'connect');
  CREATE TYPE "public"."enum__pages_v_blocks_b61_form_source" AS ENUM('website', 'connect');
  ALTER TABLE "pages_blocks_b61_form" ADD COLUMN "source" "enum_pages_blocks_b61_form_source" DEFAULT 'website';
  ALTER TABLE "pages_blocks_b61_form" ADD COLUMN "connect_form" varchar;
  ALTER TABLE "_pages_v_blocks_b61_form" ADD COLUMN "source" "enum__pages_v_blocks_b61_form_source" DEFAULT 'website';
  ALTER TABLE "_pages_v_blocks_b61_form" ADD COLUMN "connect_form" varchar;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "pages_blocks_b61_form" DROP COLUMN "source";
  ALTER TABLE "pages_blocks_b61_form" DROP COLUMN "connect_form";
  ALTER TABLE "_pages_v_blocks_b61_form" DROP COLUMN "source";
  ALTER TABLE "_pages_v_blocks_b61_form" DROP COLUMN "connect_form";
  DROP TYPE "public"."enum_pages_blocks_b61_form_source";
  DROP TYPE "public"."enum__pages_v_blocks_b61_form_source";`)
}
