/*
 * Calendar days as plain text ("2026-11-14"), already worked out for the
 * school's time zone by the server, so nothing here depends on where the phone is.
 */
const utc = (day: string) => new Date(`${day}T12:00:00Z`)
const show = (day: string, opts: Intl.DateTimeFormatOptions) => utc(day).toLocaleDateString('en-US', { ...opts, timeZone: 'UTC' })

export function addDays(day: string, n: number): string {
  const d = utc(day)
  d.setUTCDate(d.getUTCDate() + n)
  return d.toISOString().slice(0, 10)
}

/** Today at the school. */
export function today(timeZone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(now)
  const get = (k: string) => parts.find((p) => p.type === k)?.value ?? ''
  return `${get('year')}-${get('month')}-${get('day')}`
}

export const monthOf = (day: string) => day.slice(0, 7)
export const monthTitle = (month: string) => show(`${month}-01`, { month: 'long', year: 'numeric' })
export const monthShort = (day: string) => show(day, { month: 'short' })
export const dayNumber = (day: string) => String(Number(day.slice(8)))
export const weekdayShort = (day: string) => show(day, { weekday: 'short' })
export const weekday = (day: string) => show(day, { weekday: 'long' })
export const longDay = (day: string) => show(day, { weekday: 'long', month: 'long', day: 'numeric' })
export const plainDate = (day: string) => show(day, { month: 'long', day: 'numeric', year: 'numeric' })
/** "December 28", with the year only when it isn't this one. */
export const listDate = (day: string, now: string) => (day.slice(0, 4) === now.slice(0, 4) ? show(day, { month: 'long', day: 'numeric' }) : plainDate(day))

export function addMonths(month: string, n: number): string {
  const [y, m] = month.split('-').map(Number)
  const at = y * 12 + (m - 1) + n
  return `${Math.floor(at / 12)}-${String((at % 12) + 1).padStart(2, '0')}`
}

/** The weeks of a month, Sunday first; null where another month's day would be. */
export function monthWeeks(month: string): (string | null)[][] {
  const first = `${month}-01`
  const cells: (string | null)[] = Array(utc(first).getUTCDay()).fill(null)
  for (let d = first; monthOf(d) === month; d = addDays(d, 1)) cells.push(d)
  while (cells.length % 7) cells.push(null)
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
}

type Spans = { firstDay: string; lastDay: string }
export const onDay = <T extends Spans>(events: T[], day: string) => events.filter((e) => e.firstDay <= day && e.lastDay >= day)

/** The days of a month a multi-day event covers (a band on the grid) and those with a one-day event (a dot). */
export function monthMarks<T extends Spans>(events: T[], month: string): { band: Set<string>; dot: Set<string> } {
  const band = new Set<string>()
  const dot = new Set<string>()
  for (const day of monthWeeks(month).flat()) {
    if (!day) continue
    for (const e of onDay(events, day)) (e.lastDay > e.firstDay ? band : dot).add(day)
  }
  return { band, dot }
}

/** Drops events whose last day has passed. */
export const notOver = <T extends Spans>(events: T[], now: string) => events.filter((e) => e.lastDay >= now)

/** Events under month headings. One already under way is listed in the current month. */
export function byMonth<T extends Spans>(events: T[], now: string): { month: string; events: T[] }[] {
  const groups: { month: string; events: T[] }[] = []
  for (const e of events) {
    const month = monthOf(e.firstDay < now ? now : e.firstDay)
    const group = groups.find((g) => g.month === month)
    if (group) group.events.push(e)
    else groups.push({ month, events: [e] })
  }
  return groups.sort((a, b) => a.month.localeCompare(b.month))
}

/** The weekly message until its Saturday is over, since the phone's saved copy can be older than that. */
export const currentWeek = <T extends { week: string }>(sent: T | null | undefined, now: string) => (sent && now <= addDays(sent.week, 5) ? sent : null)
