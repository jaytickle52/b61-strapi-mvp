import { monthOf } from './days'
import type { ClassEvent, Grade, SchoolEvent } from './types'

/* The school's calendar and the children's class events, as one list. */

export type CalendarEvent = SchoolEvent | ClassEvent
export const isClassEvent = (e: CalendarEvent): e is ClassEvent => 'classes' in e
export const eventKey = (e: CalendarEvent) => (isClassEvent(e) ? `class-${e.id}` : e.slug)

/** In day order. On one day, what lasts all day (a holiday) comes first. */
export const together = (school: SchoolEvent[], classes: ClassEvent[]): CalendarEvent[] =>
  [...school, ...classes].sort((a, b) => a.firstDay.localeCompare(b.firstDay) || Number(b.allDay) - Number(a.allDay) || Date.parse(a.startsAt) - Date.parse(b.startsAt))

export const inMonth = <T extends { firstDay: string; lastDay: string }>(events: T[], month: string) => events.filter((e) => monthOf(e.firstDay) <= month && monthOf(e.lastDay) >= month)

/**
 * The school's events for these grades and for everyone. An event carries its
 * grades by name. No grades, or none the school offers: leave everything in.
 */
export function forTheirGrades(events: SchoolEvent[], grades: string[], offered: Grade[]): SchoolEvent[] {
  const names = offered.filter((g) => grades.includes(g.value)).map((g) => g.label)
  return names.length ? events.filter((e) => !e.grades.length || e.grades.some((g) => names.includes(g))) : events
}
