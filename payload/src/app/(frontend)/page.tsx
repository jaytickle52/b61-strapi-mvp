import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Sections from "@/components/Sections";
import { getPage, hiddenFromSearch, isPreview } from "@/lib/data";
import { themePreview } from "@/b61/lib/theme-preview";
import { seoMetadata } from "@/seo/metadata";
import { firstImage } from "@/seo/text";
import JsonLd from "@/seo/JsonLd";
import { websiteSchema } from "@/seo/schema";

// While a theme is being previewed on the Schoolbox demo (/next/theme/<name>), the
// logo and "/" open that theme's own home page (/home-<name>), not the school's.
async function homePage() {
  const theme = (await isPreview()) ? null : await themePreview(await hiddenFromSearch());
  return ((theme && theme !== "classic" && (await getPage(`home-${theme}`))) || (await getPage("home")));
}

export async function generateMetadata(): Promise<Metadata> {
  const page = await homePage();
  // The home page's title is the school's name (the layout's default), unless a meta title is set.
  return page ? seoMetadata({ meta: page.meta, content: page.sections, image: firstImage(page.sections), path: "/" }) : {};
}

export default async function HomePage() {
  const page = await homePage();
  if (!page) notFound();
  return (
    <>
      <JsonLd data={await websiteSchema()} />
      <Sections sections={page.sections ?? []} editable={await isPreview()} />
    </>
  );
}
