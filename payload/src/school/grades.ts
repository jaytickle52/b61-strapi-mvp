/*
 * Grades, for tagging news, events and announcements, and for parents to pick
 * in the school app. Values are stored: add to the list, never rename one.
 */
const nth = (n: number) => `${n}${n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th'} Grade`

export const GRADES: { label: string; value: string }[] = [
  { label: 'Preschool', value: 'ps' },
  { label: 'Pre-K', value: 'pk' },
  { label: 'Kindergarten', value: 'k' },
  ...Array.from({ length: 12 }, (_, i) => ({ label: nth(i + 1), value: `g${i + 1}` })),
]

const ORDER = GRADES.map((g) => g.value)

/** Known grades only, youngest first. */
export const cleanGrades = (v: unknown): string[] => (Array.isArray(v) ? ORDER.filter((g) => v.includes(g)) : [])
export const gradeOptions = (v: unknown) => GRADES.filter((g) => cleanGrades(v).includes(g.value))

/** Untagged is for everyone; someone who picked no grades sees everything. */
export const forGrades = (tagged: unknown, picked: string[]): boolean => {
  const t = cleanGrades(tagged)
  return !t.length || !picked.length || t.some((g) => picked.includes(g))
}

/** The app is for families already at the school; admissions news and visit days can stay on the website. */
export const hideFromAppField = {
  name: 'hideFromApp',
  label: 'Leave out of the school app',
  type: 'checkbox' as const,
  defaultValue: false,
  admin: { position: 'sidebar' as const, description: 'For things meant for new families, like an open house or application deadline. The website still shows it.' },
}

export const gradesField = (description: string) => ({
  name: 'grades',
  label: 'Grades',
  type: 'select' as const,
  hasMany: true,
  options: GRADES,
  admin: { position: 'sidebar' as const, description },
})
