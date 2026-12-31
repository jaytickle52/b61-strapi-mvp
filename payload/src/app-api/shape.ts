import { resolveLink } from '@/b61/lib/media'
import { TONE_DEFAULTS, toneOf } from '@/b61/lib/theme'
import { schoolTz, ymd } from '@/events/time'
import { eventWhen, type Announcement, type Event, type News, type School, type SchoolSetting, type Staff } from '@/lib/data'
import { cleanGrades, GRADES, gradeOptions } from '@/school/grades'
import { bodyHtml } from './html'
import { outside, type Urls } from './urls'

/*
 * What the school app receives. Every field is picked by name: a new field on
 * a collection never reaches the app until it is added here. Phones keep old
 * versions of the app for a long time, so add fields freely but don't rename
 * or remove one; a breaking change gets a new /api/app/v2.
 */

const obj = (v: unknown): any => (v && typeof v === 'object' ? v : null)
const day = (iso: string | null | undefined) => (iso ? ymd(iso) : null)

function photo(m: unknown, u: Urls) {
  const media = obj(m)
  if (!media?.url || !String(media.mimeType ?? '').startsWith('image')) return null
  const size = (name: string) => u.file(media.sizes?.[name]?.url) ?? u.file(media.url)
  return { alt: media.alt ?? '', small: size('thumbnail'), medium: size('card'), large: size('wide') }
}

const image = (m: unknown, u: Urls) => u.file(obj(m)?.url)

type Settings = Partial<SchoolSetting>

/** "2nd Grade", "3rd Grade"; empty when it is for the whole school. */
const gradeNames = (v: unknown) => gradeOptions(v).map((g) => g.label)
/** Parents-only items have no page on the website, so nothing to share. */
const shareUrl = (item: { audience?: string | null }, path: string, u: Urls) => (item.audience === 'parents' ? null : u.link(path))

const schoolCard = (school: School, s: Settings | undefined, u: Urls) => ({
  slug: school.slug,
  name: s?.schoolName || school.name,
  logo: image(s?.logo, u),
  icon: image(s?.siteIcon, u) ?? image(s?.logo, u),
  primaryColor: s?.primaryColor || '#1f3a5f',
})

export function config(school: School, s: Settings, u: Urls) {
  const tone = toneOf(s)
  return {
    ...schoolCard(school, s, u),
    logoOnDark: image(s.logoOnDark, u),
    tagline: s.tagline || null,
    timezone: schoolTz(),
    website: u.link('/'),
    calendarFeed: u.link('/calendar.ics')?.includes('/next/school/')
      ? u.file(`/calendar.ics?school=${encodeURIComponent(school.slug)}`)
      : u.link('/calendar.ics'),
    contact: { address: s.address || null, phone: s.phone || null, email: s.email || null },
    theme: {
      tone,
      primary: s.primaryColor || '#1f3a5f',
      secondary: s.secondaryColor || '#c8a24a',
      accent: s.accentColor || '#b23a2e',
      paper: s.paperColor || '#f7f3ec',
      background: s.backgroundColor || TONE_DEFAULTS[tone].background,
      text: s.textColor || TONE_DEFAULTS[tone].text,
      headingFont: s.headingFont || 'Fraunces',
      bodyFont: s.bodyFont || 'Inter',
      uiFont: s.uiFont || 'Montserrat',
    },
    // Not the header's side buttons or the footer's links: those are for families choosing a
    // school (Inquire, Visit, Apply), and the app is for families already there (Jay, 29 Dec 2026).
    /** Grades a parent can pick from. Empty: the app doesn't ask. */
    grades: GRADES.filter((g) => cleanGrades(s.gradesOffered).includes(g.value)),
    /** Whether parents can sign in to see what's needed from their family (see family.ts). */
    toDo: Boolean(school.sharedId),
    /** School settings > Parents > Parent resources. */
    families: ((s.parentLinks as any[]) ?? [])
      .map((c) => ({
        heading: (c.heading as string) || null,
        links: ((c.links as any[]) ?? []).flatMap((l) => {
          const url = l?.label ? u.link(resolveLink(l.link).href) : null
          return url ? [{ label: l.label as string, detail: (l.description as string) || null, url }] : []
        }),
      }))
      .filter((c) => c.links.length),
    social: ((s.social as any[]) ?? []).flatMap((x) => {
      const url = outside(String(x.url ?? '').trim())
      return url ? [{ platform: x.platform as string, url }] : []
    }),
  }
}

export const announcement = (a: Announcement, u: Urls) => {
  const url = a.button?.label ? u.link(resolveLink(a.button.link as any).href) : null
  return {
    id: a.id,
    title: a.title,
    message: a.message || null,
    style: a.style,
    startsAt: a.startsAt,
    endsAt: a.endsAt || null,
    /** Written in Banner Connect, so that's where to change it. */
    fromConnect: Boolean(a.connectVersion),
    button: url ? { label: a.button!.label as string, url } : null,
  }
}

export const newsCard = (n: News, u: Urls) => ({
  slug: n.slug as string,
  title: n.title,
  /** The day at the school, e.g. 2026-11-14. */
  date: day(n.date),
  summary: n.summary || null,
  photo: photo(n.image, u),
  categories: ((n.categories as any[]) ?? []).filter(obj).map((c) => ({ slug: c.slug as string, name: c.name as string })),
  grades: gradeNames(n.grades),
})

export const newsPost = (n: News, u: Urls) => ({ ...newsCard(n, u), html: bodyHtml(n.body, u), url: shareUrl(n, `/news/${n.slug}`, u) })

/** A timed event ending at midnight belongs to the day before, as on the website's calendar. */
const lastDay = (e: Event) => {
  if (!e.endsAt) return day(e.startsAt)
  const end = new Date(e.endsAt).getTime() - (e.allDay ? 0 : 1)
  return day(new Date(Math.max(end, new Date(e.startsAt).getTime())).toISOString())
}

export const eventCard = (e: Event, u: Urls) => ({
  slug: e.slug as string,
  title: e.title,
  allDay: Boolean(e.allDay),
  /** School is out. */
  noSchool: Boolean(e.noSchool),
  startsAt: e.startsAt,
  endsAt: e.endsAt || null,
  /** The days it covers at the school, and the wording the website uses. */
  firstDay: day(e.startsAt),
  lastDay: lastDay(e),
  when: eventWhen(e),
  location: e.location || null,
  summary: e.summary || null,
  photo: photo(e.image, u),
  grades: gradeNames(e.grades),
})

export const eventDetail = (e: Event, u: Urls) => ({ ...eventCard(e, u), html: bodyHtml(e.description, u), url: shareUrl(e, `/events/${e.slug}`, u) })

export const staffCard = (p: Staff, u: Urls) => ({
  id: p.id,
  name: p.name,
  role: p.role,
  department: p.department || null,
  email: p.email || null,
  phone: p.phone || null,
  /** The grades they teach, as values (g2). Empty for anyone who isn't a teacher. */
  teaches: cleanGrades(p.grades),
  photo: photo(p.photo, u),
  /** Not shown since December 2026. Phones with an older copy of the app still show it. */
  html: bodyHtml(p.bio, u),
})
