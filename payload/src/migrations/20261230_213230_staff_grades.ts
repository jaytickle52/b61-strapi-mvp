import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_staff_grades" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TYPE "public"."enum__staff_v_version_grades" AS ENUM('ps', 'pk', 'k', 'g1', 'g2', 'g3', 'g4', 'g5', 'g6', 'g7', 'g8', 'g9', 'g10', 'g11', 'g12');
  CREATE TABLE "staff_grades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_staff_grades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_staff_v_version_grades" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__staff_v_version_grades",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "staff_grades" ADD CONSTRAINT "staff_grades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."staff"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_staff_v_version_grades" ADD CONSTRAINT "_staff_v_version_grades_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_staff_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "staff_grades_order_idx" ON "staff_grades" USING btree ("order");
  CREATE INDEX "staff_grades_parent_idx" ON "staff_grades" USING btree ("parent_id");
  CREATE INDEX "_staff_v_version_grades_order_idx" ON "_staff_v_version_grades" USING btree ("order");
  CREATE INDEX "_staff_v_version_grades_parent_idx" ON "_staff_v_version_grades" USING btree ("parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "staff_grades" CASCADE;
  DROP TABLE "_staff_v_version_grades" CASCADE;
  DROP TYPE "public"."enum_staff_grades";
  DROP TYPE "public"."enum__staff_v_version_grades";`)
}
