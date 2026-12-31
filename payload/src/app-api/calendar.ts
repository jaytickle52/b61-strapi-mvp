import { zoned } from '@/events/time'
import { linesHtml, ours, type Line } from './this-week'

/*
 * What teachers add to the calendars of a parent's children's classes. The app
 * lists it with the school's own events. It lives in Banner Connect
 * (src/lib/classes/events.ts there), which decides whose it is; we keep nothing.
 */

type ClassEvent = {
  id: string
  classes: string[]
  title: string
  lines: Line[]
  text: string
  place: string | null
  firstDay: string
  lastDay: string
  /** The exact moment; null when it's all day. */
  startsAt: string | null
  endsAt: string | null
}
type Found = { grades: string[]; classes: { id: string; name: string }[]; events: ClassEvent[] }

/** For the app. */
export function classEvents(body: Found) {
  const names = new Map(body.classes.map((c) => [c.id, c.name]))
  return {
    /** Their children's grades, as the website has them, for the school's own events. */
    grades: ours(body.grades),
    events: body.events.map((e) => ({
      id: e.id,
      title: e.title,
      classes: e.classes.flatMap((id) => names.get(id) ?? []),
      allDay: !e.startsAt,
      startsAt: e.startsAt ?? zoned(e.firstDay).toISOString(),
      endsAt: e.startsAt ? e.endsAt : e.lastDay > e.firstDay ? zoned(e.lastDay).toISOString() : null,
      firstDay: e.firstDay,
      lastDay: e.lastDay,
      location: e.place,
      html: linesHtml(e.lines),
      text: e.text || null,
    })),
  }
}
