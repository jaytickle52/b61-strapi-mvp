import type { FamilyChild, Grade, Person } from './types'

/* My Teachers: who teaches this family's children, by grade. */

export type TeacherGroup = { title: string; teachers: Person[] }

/** One group for each child of a signed-in parent, or for each grade picked on this phone. */
export function teacherGroups(staff: Person[], children: FamilyChild[] | undefined, picked: Grade[]): TeacherGroup[] {
  const groups = children?.length
    ? children.map((c) => ({ title: c.grade ? `${c.firstName}, ${c.grade}` : c.firstName, grades: c.grades }))
    : picked.map((g) => ({ title: g.label, grades: [g.value] }))
  return groups.map(({ title, grades }) => ({
    title,
    // Whoever teaches the fewest grades first: a homeroom teacher before music and PE. The rest keep the school's order.
    teachers: staff.filter((p) => p.teaches?.some((g) => grades.includes(g))).sort((a, b) => a.teaches!.length - b.teaches!.length),
  }))
}
