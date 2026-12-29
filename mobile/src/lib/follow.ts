/* What this phone keeps about the school it follows. Nothing here says who the parent is. */

export type Follow = {
  /** The school's app code, which the school gives families. */
  code: string
  slug: string
  /** Children's grades, picked on this phone. Empty: show everything. */
  grades: string[]
  /** This phone asked for urgent alerts. */
  alerts: boolean
}

/** However it was typed or pasted: "k7qm-3xvp " → K7QM3XVP */
export const tidyCode = (typed: string) => typed.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8)
/** As it looks on the school's message: K7QM-3XVP */
export const showCode = (code: string) => (code.length > 4 ? `${code.slice(0, 4)}-${code.slice(4)}` : code)

/** The saved choice, or null when there is none or it can't be read. */
export function readFollow(saved: string | null): Follow | null {
  try {
    const f = JSON.parse(saved ?? 'null')
    if (typeof f?.code !== 'string' || typeof f.slug !== 'string') return null
    return { code: f.code, slug: f.slug, grades: Array.isArray(f.grades) ? f.grades.filter((g: unknown) => typeof g === 'string') : [], alerts: f.alerts === true }
  } catch {
    return null
  }
}

/** Only grades the school still offers count, so a removed one can't hide things with no way to unpick it. */
export const activeGrades = (picked: string[], offered: { value: string }[] | undefined) => (offered ? picked.filter((g) => offered.some((o) => o.value === g)) : picked)

/** "/news?page=2" with the picked grades added. */
export const withGrades = (path: string, grades: string[]) => (grades.length ? `${path}${path.includes('?') ? '&' : '?'}grades=${grades.join(',')}` : path)

/** "Kindergarten and 2nd Grade" */
export const gradeList = (labels: string[]) => (labels.length < 2 ? labels.join('') : `${labels.slice(0, -1).join(', ')} and ${labels[labels.length - 1]}`)
