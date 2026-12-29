import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "staff" ADD COLUMN "phone" varchar;
  ALTER TABLE "_staff_v" ADD COLUMN "version_phone" varchar;
  ALTER TABLE "schools" ADD COLUMN "in_app" boolean DEFAULT false;
  ALTER TABLE "schools" ADD COLUMN "shared_id" varchar;
  -- Added by hand: every existing school gets its shared ID, and the demo schools go in the app.
  UPDATE "schools" SET "shared_id" = gen_random_uuid()::text WHERE "shared_id" IS NULL;
  UPDATE "schools" SET "in_app" = true WHERE "slug" IN ('cedar-ridge', 'harbor-oaks', 'schoolbox');
  CREATE UNIQUE INDEX "schools_shared_id_idx" ON "schools" USING btree ("shared_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "schools_shared_id_idx";
  ALTER TABLE "staff" DROP COLUMN "phone";
  ALTER TABLE "_staff_v" DROP COLUMN "version_phone";
  ALTER TABLE "schools" DROP COLUMN "in_app";
  ALTER TABLE "schools" DROP COLUMN "shared_id";`)
}
