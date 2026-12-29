import { longDay, monthOf, monthShort, weekday, weekdayShort } from './days'
import type { SchoolEvent } from './types'

/*
 * When an event is, in the design system's words. A date is never said twice:
 * what the left side of a row shows, the line under the name leaves out.
 */
type Timed = Pick<SchoolEvent, 'allDay' | 'startsAt' | 'endsAt' | 'firstDay' | 'lastDay' | 'location'>

/** "9:00 to 11:00 AM", "9:00 AM to 12:00 PM", "6:00 PM"; null for an all-day event. */
export function timeRange(e: Pick<Timed, 'allDay' | 'startsAt' | 'endsAt'>, timeZone: string): string | null {
  if (e.allDay) return null
  const at = (iso: string) => {
    const parts = new Intl.DateTimeFormat('en-US', { timeZone, hour: 'numeric', minute: '2-digit', hour12: true }).formatToParts(new Date(iso))
    const get = (k: string) => parts.find((p) => p.type === k)?.value ?? ''
    return { clock: `${get('hour')}:${get('minute')}`, half: get('dayPeriod').toUpperCase() }
  }
  const start = at(e.startsAt)
  if (!e.endsAt || e.endsAt === e.startsAt) return `${start.clock} ${start.half}`
  const end = at(e.endsAt)
  return `${start.clock}${start.half === end.half ? '' : ` ${start.half}`} to ${end.clock} ${end.half}`
}

const several = (e: Timed) => e.lastDay > e.firstDay

/** The small word over the day number: the weekday under a month heading, otherwise the month. */
export const dayLabel = (e: Timed, underMonth?: string) => (underMonth === monthOf(e.firstDay) ? weekdayShort(e.firstDay) : monthShort(e.firstDay))

/** The line under an event's name. */
export function rowDetail(e: Timed, timeZone: string, underMonth?: string): string {
  if (several(e)) return [`Through ${longDay(e.lastDay)}`, e.location].filter(Boolean).join(', ')
  const day = underMonth === monthOf(e.firstDay) ? null : weekday(e.firstDay)
  return [day, timeRange(e, timeZone) ?? (day ? null : 'All day'), e.location].filter(Boolean).join(', ')
}

/** The two lines at the top of an event: the day, then the time (or the last day). */
export function factLines(e: Timed, timeZone: string): string[] {
  return [longDay(e.firstDay), several(e) ? `Through ${longDay(e.lastDay)}` : (timeRange(e, timeZone) ?? 'All day')]
}

/** When the phone last saved this content: "today at 7:42 AM", "Saturday, December 26 at 7:42 AM". */
export function savedWhen(at: number, now = new Date()): string {
  const d = new Date(at)
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })
  const midnight = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime()
  const ago = Math.round((midnight(now) - midnight(d)) / 86_400_000)
  const day = ago <= 0 ? 'today' : ago === 1 ? 'yesterday' : d.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })
  return `${day} at ${time}`
}
