import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_school_settings_heading_font" ADD VALUE 'Zilla Slab' BEFORE 'Montserrat';
  ALTER TYPE "public"."enum_school_settings_heading_font" ADD VALUE 'Bitter' BEFORE 'Montserrat';
  ALTER TYPE "public"."enum_school_settings_accent_font" ADD VALUE 'Zilla Slab' BEFORE 'Montserrat';
  ALTER TYPE "public"."enum_school_settings_accent_font" ADD VALUE 'Bitter' BEFORE 'Montserrat';
  ALTER TYPE "public"."enum__school_settings_v_version_heading_font" ADD VALUE 'Zilla Slab' BEFORE 'Montserrat';
  ALTER TYPE "public"."enum__school_settings_v_version_heading_font" ADD VALUE 'Bitter' BEFORE 'Montserrat';
  ALTER TYPE "public"."enum__school_settings_v_version_accent_font" ADD VALUE 'Zilla Slab' BEFORE 'Montserrat';
  ALTER TYPE "public"."enum__school_settings_v_version_accent_font" ADD VALUE 'Bitter' BEFORE 'Montserrat';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "school_settings" ALTER COLUMN "heading_font" SET DATA TYPE text;
  ALTER TABLE "school_settings" ALTER COLUMN "heading_font" SET DEFAULT 'Fraunces'::text;
  DROP TYPE "public"."enum_school_settings_heading_font";
  CREATE TYPE "public"."enum_school_settings_heading_font" AS ENUM('Fraunces', 'Playfair Display', 'Merriweather', 'EB Garamond', 'Lora', 'Libre Baskerville', 'Cormorant Garamond', 'Crimson Pro', 'Roboto Slab', 'Montserrat', 'Poppins', 'Inter', 'Source Sans 3', 'Lato', 'Open Sans', 'Raleway', 'Nunito', 'Nunito Sans', 'Work Sans', 'DM Sans', 'Roboto', 'Josefin Sans', 'Oswald');
  ALTER TABLE "school_settings" ALTER COLUMN "heading_font" SET DEFAULT 'Fraunces'::"public"."enum_school_settings_heading_font";
  ALTER TABLE "school_settings" ALTER COLUMN "heading_font" SET DATA TYPE "public"."enum_school_settings_heading_font" USING "heading_font"::"public"."enum_school_settings_heading_font";
  ALTER TABLE "school_settings" ALTER COLUMN "accent_font" SET DATA TYPE text;
  DROP TYPE "public"."enum_school_settings_accent_font";
  CREATE TYPE "public"."enum_school_settings_accent_font" AS ENUM('Fraunces', 'Playfair Display', 'Merriweather', 'EB Garamond', 'Lora', 'Libre Baskerville', 'Cormorant Garamond', 'Crimson Pro', 'Roboto Slab', 'Montserrat', 'Poppins', 'Inter', 'Source Sans 3', 'Lato', 'Open Sans', 'Raleway', 'Nunito', 'Nunito Sans', 'Work Sans', 'DM Sans', 'Roboto', 'Josefin Sans', 'Oswald');
  ALTER TABLE "school_settings" ALTER COLUMN "accent_font" SET DATA TYPE "public"."enum_school_settings_accent_font" USING "accent_font"::"public"."enum_school_settings_accent_font";
  ALTER TABLE "_school_settings_v" ALTER COLUMN "version_heading_font" SET DATA TYPE text;
  ALTER TABLE "_school_settings_v" ALTER COLUMN "version_heading_font" SET DEFAULT 'Fraunces'::text;
  DROP TYPE "public"."enum__school_settings_v_version_heading_font";
  CREATE TYPE "public"."enum__school_settings_v_version_heading_font" AS ENUM('Fraunces', 'Playfair Display', 'Merriweather', 'EB Garamond', 'Lora', 'Libre Baskerville', 'Cormorant Garamond', 'Crimson Pro', 'Roboto Slab', 'Montserrat', 'Poppins', 'Inter', 'Source Sans 3', 'Lato', 'Open Sans', 'Raleway', 'Nunito', 'Nunito Sans', 'Work Sans', 'DM Sans', 'Roboto', 'Josefin Sans', 'Oswald');
  ALTER TABLE "_school_settings_v" ALTER COLUMN "version_heading_font" SET DEFAULT 'Fraunces'::"public"."enum__school_settings_v_version_heading_font";
  ALTER TABLE "_school_settings_v" ALTER COLUMN "version_heading_font" SET DATA TYPE "public"."enum__school_settings_v_version_heading_font" USING "version_heading_font"::"public"."enum__school_settings_v_version_heading_font";
  ALTER TABLE "_school_settings_v" ALTER COLUMN "version_accent_font" SET DATA TYPE text;
  DROP TYPE "public"."enum__school_settings_v_version_accent_font";
  CREATE TYPE "public"."enum__school_settings_v_version_accent_font" AS ENUM('Fraunces', 'Playfair Display', 'Merriweather', 'EB Garamond', 'Lora', 'Libre Baskerville', 'Cormorant Garamond', 'Crimson Pro', 'Roboto Slab', 'Montserrat', 'Poppins', 'Inter', 'Source Sans 3', 'Lato', 'Open Sans', 'Raleway', 'Nunito', 'Nunito Sans', 'Work Sans', 'DM Sans', 'Roboto', 'Josefin Sans', 'Oswald');
  ALTER TABLE "_school_settings_v" ALTER COLUMN "version_accent_font" SET DATA TYPE "public"."enum__school_settings_v_version_accent_font" USING "version_accent_font"::"public"."enum__school_settings_v_version_accent_font";`)
}
