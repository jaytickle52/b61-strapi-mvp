import { cache } from 'react'
import { clip, descriptionFrom, plainText } from '@/seo/text'
import { getStaff, type Staff } from './data'
import { slugify } from './slugify'

/*
 * The staff directory: each person with their page address (/staff/<name>),
 * and the departments to filter by. The address comes from the name, so there
 * is nothing for a school to fill in; two people with one name get -2, -3.
 */
export type Person = Staff & { slug: string; hasBio: boolean; excerpt: string }

export const getPeople = cache(async (): Promise<Person[]> => {
  const used = new Map<string, number>()
  return (await getStaff(500)).map((p) => {
    const base = slugify(p.name ?? '') || `person-${p.id}`
    const n = (used.get(base) ?? 0) + 1
    used.set(base, n)
    const hasBio = Boolean(plainText(p.bio, 50))
    return { ...p, slug: n > 1 ? `${base}-${n}` : base, hasBio, excerpt: hasBio ? clip(descriptionFrom({ body: p.bio }), 110) : '' }
  })
})

export type Department = { name: string; slug: string }

/** Departments in the order their first person appears, so the school's own drag order decides. */
export function departmentsOf(people: Person[]): Department[] {
  const seen = new Map<string, Department>()
  for (const p of people) {
    const name = p.department?.trim()
    const slug = name ? slugify(name) : ''
    if (name && slug && !seen.has(slug)) seen.set(slug, { name, slug })
  }
  return [...seen.values()]
}

export const inDepartment = (p: Person, slug: string) => slugify(p.department?.trim() ?? '') === slug
