import { addDays } from './days'
import type { SchoolEvent } from './types'

/* Addresses and times handed to the phone's own apps: dialer, calendar. */

/** "(864) 555-0100 ext. 12" → a number the phone can dial, pausing before the extension. */
export function dial(phone: string): string {
  const [main, ext] = phone.split(/\s*(?:ext\.?|x|#)\s*/i)
  const digits = main.replace(/[^\d+]/g, '')
  return `tel:${digits}${ext && /^\d+$/.test(ext) ? `,${ext}` : ''}`
}

/** Follow the whole school calendar: Apple Calendar on iPhone, Google Calendar on Android. */
export function subscribeUrl(feed: string, os: string): string {
  const webcal = feed.replace(/^https?:/, 'webcal:')
  return os === 'ios' ? webcal : `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcal)}`
}

export type Details = Pick<SchoolEvent, 'title' | 'allDay' | 'startsAt' | 'endsAt' | 'firstDay' | 'lastDay' | 'location' | 'summary'>

/**
 * Start and end for the phone's calendar. A timed event with no end gets an
 * hour. An all-day event goes in by its day at the school, not a moment in
 * time, so it can't slip a day in another time zone: Android wants midnight
 * UTC with the day after as the end, iPhone wants local midnight on the last day.
 */
export function calendarTimes(e: Details, os: string): { startDate: Date; endDate: Date } {
  if (!e.allDay) {
    const start = new Date(e.startsAt)
    return { startDate: start, endDate: e.endsAt ? new Date(e.endsAt) : new Date(start.getTime() + 3_600_000) }
  }
  if (os === 'android') return { startDate: new Date(`${e.firstDay}T00:00:00Z`), endDate: new Date(`${addDays(e.lastDay, 1)}T00:00:00Z`) }
  return { startDate: new Date(`${e.firstDay}T00:00:00`), endDate: new Date(`${e.lastDay}T00:00:00`) }
}

const stamp = (d: Date, allDay: boolean) => {
  const s = d.toISOString().replace(/[-:]|\.\d{3}/g, '')
  return allDay ? s.slice(0, 8) : s
}

/** The same event as a Google Calendar link, for anywhere the phone's own form can't open. */
export function googleUrl(e: Details): string {
  const { startDate, endDate } = calendarTimes(e, 'android')
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: e.title,
    dates: `${stamp(startDate, e.allDay)}/${stamp(endDate, e.allDay)}`,
    ...(e.location ? { location: e.location } : {}),
    ...(e.summary ? { details: e.summary } : {}),
  })
  return `https://calendar.google.com/calendar/render?${q}`
}

/** The school's square mark, if it set one. The server falls back to the full logo, which is no good at 48px. */
export const squareMark = (s: { icon: string | null; logo: string | null }) => (s.icon && s.icon !== s.logo ? s.icon : null)
