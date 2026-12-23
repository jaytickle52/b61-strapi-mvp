import type { Metadata } from "next";
import type { CSSProperties } from "react";
import Link from "next/link";
import PageHeader from "@/components/PageHeader";
import RichText from "@/components/RichText";
import JsonLd from "@/seo/JsonLd";
import { asMedia, focusOf, imgProps } from "@/b61/lib/media";
import { isPreview } from "@/lib/data";
import { getPeople } from "@/lib/staff";
import { seoMetadata } from "@/seo/metadata";
import { redirectOrNotFound } from "@/seo/redirect";
import { personSchema } from "@/seo/schema";

// Only people with a bio have a page (an editor's preview shows one either way).
const find = async (slug: string) => {
  const person = (await getPeople()).find((p) => p.slug === slug);
  return person && (person.hasBio || (await isPreview())) ? person : null;
};

export async function generateMetadata({ params }: PageProps<"/staff/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = await find(slug);
  return p ? seoMetadata({ title: `${p.name}, ${p.role}`, image: p.photo, content: { body: p.bio }, path: `/staff/${slug}` }) : {};
}

export default async function PersonPage({ params }: PageProps<"/staff/[slug]">) {
  const { slug } = await params;
  const p = await find(slug);
  if (!p) return redirectOrNotFound(`/staff/${slug}`);
  const img = imgProps(p.photo as any, "(min-width: 768px) 340px, 92vw");
  const focus = focusOf(p.photo as any);
  return (
    <>
      <JsonLd data={await personSchema(p)} />
      <PageHeader eyebrow={p.department ?? undefined} title={p.name} intro={p.role} crumbs={[{ name: "Our team", path: "/staff" }, { name: p.name, path: `/staff/${slug}` }]} />
      <article className="b61-wrap b61-wrap--band">
        <div className="b61-person">
          {img && <img {...img} alt={asMedia(p.photo as any)?.alt ?? ""} className="b61-person__photo b61-photo" style={focus ? ({ "--b61-photo-focus": focus } as CSSProperties) : undefined} />}
          <div className="max-w-3xl">
            <RichText content={p.bio} />
            <p className="b61-person__back">
              <Link href="/staff">See the whole team</Link>
            </p>
          </div>
        </div>
      </article>
    </>
  );
}
