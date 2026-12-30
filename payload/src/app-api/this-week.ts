import escapeHTML from 'escape-html'
import type { School } from '@/payload-types'
import { forGrades, gradeOptions } from '@/school/grades'
import { outside } from './urls'

/*
 * This Week: the weekly message to current families, written and sent in
 * Banner Connect (src/lib/this-week in jaytickle52/banner-connect-app). The app
 * only ever talks to us, so we ask Banner Connect for the last one that went
 * out, with the same app code the parent used, and pick the parts for their
 * grades. It names no family or child.
 */

export const bannerConnect = () => (process.env.BANNER_CONNECT_URL || 'https://banner-connect-app.vercel.app').replace(/\/$/, '')

export type Line = { li?: boolean; runs: { t: string; href?: string }[] }
type Sent = {
  label: string
  week: string
  parts: { name: string; about: string; grades: string[]; lines: Line[] }[]
  todos: { kind?: 'do' | 'sign' | 'signup'; title: string; url: string | null; dueOn: string; grades: string[] }[]
  days: { day: string; events: { title: string; time: string; place: string | null; grades: string[] }[]; lunch: string }[]
}

/** Banner Connect writes grades PK, K, 1 to 12, and has one Pre-K where a website can have two. */
export const ours = (grades: string[]) => grades.flatMap((g) => (g === 'PK' ? ['ps', 'pk'] : g === 'K' ? ['k'] : [`g${g}`]))
const names = (grades: string[]) => gradeOptions(ours(grades.filter((g) => g !== 'PK'))).map((g) => g.label)
const labels = (grades: string[]) => [...(grades.includes('PK') ? ['Pre-K'] : []), ...names(grades)]

/** One child's grade in our words. Banner Connect has one grade before Kindergarten; we have two. */
export const gradeName = (grade: string): string | null => labels([grade])[0] ?? null

/** A teacher's lines as the simple tags the app styles. */
export function linesHtml(lines: Line[]) {
  const words = (l: Line) =>
    l.runs
      .map((r) => {
        const href = r.href ? outside(r.href) : null
        return href ? `<a href="${escapeHTML(href)}">${escapeHTML(r.t)}</a>` : escapeHTML(r.t)
      })
      .join('')
  return lines
    .map((l, i) => (l.li ? `${lines[i - 1]?.li ? '' : '<ul>'}<li>${words(l)}</li>${lines[i + 1]?.li ? '' : '</ul>'}` : `<p>${words(l)}</p>`))
    .join('')
}

/** Null when there is none to show. Throws when Banner Connect doesn't answer, so the phone keeps its saved copy. */
export async function thisWeek(school: School, picked: string[]) {
  if (!school.sharedId) return null
  const res = await fetch(`${bannerConnect()}/api/app/this-week/${school.sharedId}`, {
    headers: { Authorization: `School ${school.appCode}` },
    signal: AbortSignal.timeout(6000),
    cache: 'no-store',
  })
  // Not set up there, or set up with an older code.
  if (res.status === 401) return null
  if (!res.ok) throw new Error(`Banner Connect answered ${res.status}`)
  const sent = ((await res.json()) as { thisWeek: Sent | null }).thisWeek
  if (!sent) return null
  const mine = <T extends { grades: string[] }>(list: T[]) => list.filter((x) => forGrades(ours(x.grades), picked))
  const week = {
    label: sent.label,
    /** Its Monday. */
    week: sent.week,
    todos: mine(sent.todos).map((t) => ({ kind: t.kind ?? 'do', title: t.title, url: t.url ? outside(t.url) : null, dueOn: t.dueOn, grades: labels(t.grades) })),
    parts: mine(sent.parts).map((p) => ({ name: p.name, about: p.about || null, grades: labels(p.grades), html: linesHtml(p.lines) })),
    days: sent.days
      .map((d) => ({ day: d.day, lunch: d.lunch || null, events: mine(d.events).map((e) => ({ title: e.title, time: e.time || null, place: e.place, grades: labels(e.grades) })) }))
      .filter((d) => d.lunch || d.events.length),
  }
  return week.todos.length || week.parts.length || week.days.length ? week : null
}
