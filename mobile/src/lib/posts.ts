import { addDays, listDate, today, weekday } from './days'
import type { ClassChild, ClassFeed, ClassPost, Homework } from './types'

/* Pieces of the Classes tab that need no phone, so tests can run them. */

/** "today", "yesterday", "Monday", then "December 12". */
export function postedWhen(iso: string, timeZone: string, now = new Date()): string {
  const day = today(timeZone, new Date(iso))
  const to = today(timeZone, now)
  if (day >= to) return 'today'
  if (day === addDays(to, -1)) return 'yesterday'
  return day > addDays(to, -7) ? weekday(day) : listDate(day, to)
}

/** "today", "tomorrow", "Friday", then "January 12". */
export function dueWhen(day: string, now: string): string {
  if (day <= now) return 'today'
  if (day === addDays(now, 1)) return 'tomorrow'
  return day < addDays(now, 7) ? weekday(day) : listDate(day, now)
}

/** "4 due tomorrow": how much is due on the soonest day. Null when nothing is. */
export function dueNext(homework: Homework[], now: string): string | null {
  const [first] = dueByDay(homework)
  return first ? `${first.items.reduce((n, h) => n + (h.items ?? 1), 0)} due ${dueWhen(first.day, now)}` : null
}

/** What's due, day by day, soonest first. */
export const dueByDay = (homework: Homework[]) =>
  [...new Set(homework.map((h) => h.due))].sort().map((day) => ({ day, items: homework.filter((h) => h.due === day) }))

/** "Today, 3:05 PM" */
export function sentWhen(iso: string, timeZone: string, now?: Date): string {
  const time = new Date(iso).toLocaleTimeString('en-US', { timeZone, hour: 'numeric', minute: '2-digit' }).replace(/\s/g, ' ')
  return `${postedWhen(iso, timeZone, now).replace(/^[ty]/, (x) => x.toUpperCase())}, ${time}`
}

/** Who posted it and when. Names the class when the child has more than one. */
export function byLine(p: ClassPost, feed: ClassFeed, child: ClassChild | undefined, now?: Date): string {
  const name = (child?.classes.length ?? 0) > 1 ? feed.classes.find((c) => c.id === p.classId)?.name : null
  // "Mrs. Carter's 2nd Grade" says who already.
  return [name?.includes(p.author) ? null : p.author, name, postedWhen(p.at, feed.timezone, now)].filter(Boolean).join(', ')
}

/** The newest posts, with older ones this phone already loaded still under them. */
export function joined(fresh: ClassFeed, old: ClassFeed | null): ClassFeed {
  const last = fresh.posts[fresh.posts.length - 1]
  const older = fresh.more && last ? (old?.posts.filter((p) => p.at < last.at) ?? []) : []
  return older.length ? { ...fresh, posts: [...fresh.posts, ...older], more: old!.more } : fresh
}

/** The post with this parent's tap already counted. The same face again takes it back. */
export function withFace(p: ClassPost, face: string | null): ClassPost {
  return { ...p, mine: face, faces: p.faces.map((f) => ({ ...f, count: f.count + Number(f.id === face) - Number(f.id === p.mine) })) }
}

export const commentCount = (n: number) => (n === 0 ? 'Comment' : n === 1 ? '1 comment' : `${n} comments`)
