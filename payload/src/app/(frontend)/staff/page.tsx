import { seoMetadata } from "@/seo/metadata";
import { cardsFrom } from "@/b61/demo";
import Sections from "@/components/Sections";
import PageHeader from "@/components/PageHeader";
import FilterChips from "@/components/FilterChips";
import JsonLd from "@/seo/JsonLd";
import { staffSchema } from "@/seo/schema";
import { departmentsOf, getPeople, inDepartment } from "@/lib/staff";

// Fewer than two departments: nothing to filter.
const pick = async (sp: Awaited<PageProps<"/staff">["searchParams"]>) => {
  const people = await getPeople();
  const departments = departmentsOf(people);
  const active = typeof sp.department === "string" ? departments.find((d) => d.slug === sp.department) : undefined;
  return { people, departments: departments.length > 1 ? departments : [], active };
};

export async function generateMetadata({ searchParams }: PageProps<"/staff">) {
  const { active } = await pick(await searchParams);
  // Filtered views repeat the same people: kept out of results, links still followed.
  return seoMetadata({
    title: active ? `${active.name} staff` : "Our team",
    path: "/staff",
    noindexFollow: Boolean(active),
    fallback: active ? `Meet the ${active.name} staff of {school}.` : "Meet the teachers and staff of {school}.",
  });
}

export default async function StaffPage({ searchParams }: PageProps<"/staff">) {
  const { people, departments, active } = await pick(await searchParams);
  const shown = active ? people.filter((p) => inDepartment(p, active.slug)) : people;
  return (
    <>
      {shown.length > 0 && <JsonLd data={await staffSchema(shown)} />}
      <PageHeader eyebrow="People" title="Our team" />
      {departments.length > 0 && (
        <div className="b61-wrap pt-10">
          <FilterChips
            label="Staff departments"
            chips={[{ href: "/staff", label: "Everyone", on: !active }, ...departments.map((d) => ({ href: `/staff?department=${d.slug}`, label: d.name, on: active?.slug === d.slug }))]}
          />
        </div>
      )}
      <Sections
        titled
        sections={[{ ...cardsFrom({ source: "staff", limit: 500, columns: "four", tone: "light" }), id: "all", entrance: "off", padTop: "tight", department: active?.slug }]}
      />
    </>
  );
}
