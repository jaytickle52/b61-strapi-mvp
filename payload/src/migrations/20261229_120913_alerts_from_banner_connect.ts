import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "announcements" ADD COLUMN "connect_id" varchar;
  ALTER TABLE "announcements" ADD COLUMN "connect_version" numeric;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_connect_id" varchar;
  ALTER TABLE "_announcements_v" ADD COLUMN "version_connect_version" numeric;
  CREATE UNIQUE INDEX "announcements_connect_id_idx" ON "announcements" USING btree ("connect_id");
  CREATE INDEX "_announcements_v_version_version_connect_id_idx" ON "_announcements_v" USING btree ("version_connect_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "announcements_connect_id_idx";
  DROP INDEX "_announcements_v_version_version_connect_id_idx";
  ALTER TABLE "announcements" DROP COLUMN "connect_id";
  ALTER TABLE "announcements" DROP COLUMN "connect_version";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_connect_id";
  ALTER TABLE "_announcements_v" DROP COLUMN "version_connect_version";`)
}
