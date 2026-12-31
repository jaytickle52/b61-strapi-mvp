import { FAMILY_READ, SITE_READ } from '@/access'
import { cache } from 'react'
import { cookies, draftMode, headers } from 'next/headers'
import { unstable_cache } from 'next/cache'
import { getPayload, type Where } from 'payload'
import config from '@payload-config'
import { ymd } from '@/events/time'
import { CACHE_SECONDS, CACHE_VERSION, quarterHour, SCHOOLS_TAG, schoolTag } from '@/cache/tags'
import { twoFactorPending } from '@/users/two-factor-rules'
import { readPreviewToken, SETUP_PREVIEW_COOKIE } from '@/setup/preview-token'
import { BUILDABLE_STAGES } from '@/setup/stages'
import { firstImage } from '@/seo/text'
import type { Announcement, Event, Media, News, NewsCategory, Page, School, SchoolSetting, Staff } from '@/payload-types'

export type { Announcement, Event, Media, News, NewsCategory, Page, School, SchoolSetting, Staff }
export type Audience = 'public' | 'parents'

export const payloadClient = () => getPayload({ config })

/**
 * Who is reading. Visitors get published content only, through the same access
 * rules the API enforces. An editor in preview (signed in to the admin, which
 * lives on this same site) gets drafts, so the live preview shows every keystroke.
 */
const reader = cache(async () => {
  const payload = await payloadClient()
  const { isEnabled } = await draftMode()
  if (!isEnabled) return { payload, user: null, draft: false, setupSchool: null }
  const { user: signedIn } = await payload.auth({ headers: await headers() })
  // A session still owing its two-factor code counts as signed out.
  const user = signedIn && !twoFactorPending(signedIn) ? signedIn : null
  if (user) return { payload, user, draft: true, setupSchool: null }
  // A school leader with a signed setup preview link (src/setup/preview-token.ts):
  // drafts of that one school only, while it is in setup.
  const granted = readPreviewToken((await cookies()).get(SETUP_PREVIEW_COOKIE)?.value)
  return { payload, user: null, draft: false, setupSchool: granted }
})

/**
 * Whether drafts show: an editor in preview, or a setup preview link for this
 * school while it is in Setup or Review. `editable` is false for the setup
 * preview (no admin to click through to).
 */
const drafts = cache(async () => {
  const [r, school] = await Promise.all([reader(), currentSchool()])
  if (r.draft) return { ...r, schoolId: school?.id ?? -1, viaLink: false }
  const ok = r.setupSchool != null && school != null && String(school.id) === String(r.setupSchool) && BUILDABLE_STAGES.includes((school as any).setupStage)
  return { ...r, draft: ok, schoolId: school?.id ?? -1, viaLink: ok }
})

/** Editor preview (live preview, click-to-field). False for a setup preview link. */
export const isPreview = async () => (await reader()).draft

/** The cookie that picks a school on an address that isn't any school's own domain (the demo URL). */
export const SCHOOL_COOKIE = 'b61-school'

/**
 * Which school this request is for:
 * 1. the web address, when it is one of a school's Domains (real sites);
 * 2. otherwise the school picked with /next/school/<slug> or by the admin's preview;
 * 3. otherwise DEFAULT_SCHOOL, or the first school.
 */
export const currentSchool = cache(async (): Promise<School | null> => {
  const h = await headers()
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? '').split(',')[0].trim().split(':')[0].toLowerCase()
  const picked = (await cookies()).get(SCHOOL_COOKIE)?.value ?? ''
  return lookupSchool(host, picked)
})

/** The school for an address and picker cookie. Cached; cleared when any school changes (src/cache). */
const lookupSchool = unstable_cache(
  async (host: string, picked: string): Promise<School | null> => {
    const payload = await payloadClient()
    const one = async (where: Where) =>
      (await payload.find({ collection: 'schools', where, limit: 1, depth: 0, overrideAccess: true })).docs[0] ?? null
    if (host) {
      const byHost = await one({ 'domains.domain': { equals: host } })
      if (byHost) return byHost
    }
    if (picked) {
      const bySlug = await one(/^\d+$/.test(picked) ? { id: { equals: Number(picked) } } : { slug: { equals: picked } })
      if (bySlug) return bySlug
    }
    if (process.env.DEFAULT_SCHOOL) {
      const fallback = await one({ slug: { equals: process.env.DEFAULT_SCHOOL } })
      if (fallback) return fallback
    }
    return (await payload.find({ collection: 'schools', sort: 'createdAt', limit: 1, depth: 0, overrideAccess: true })).docs[0] ?? null
  },
  ['current-school', CACHE_VERSION],
  { tags: [SCHOOLS_TAG], revalidate: CACHE_SECONDS },
)

/** Adds "this school only" to a query. */
const scoped = async (where?: Where): Promise<Where> => {
  const school = await currentSchool()
  const mine: Where = { school: { equals: school?.id ?? -1 } }
  return where ? { and: [mine, where] } : mine
}

type SiteCollection = 'pages' | 'events' | 'news' | 'news-categories' | 'staff' | 'announcements' | 'school-settings'
type FindOpts = { where?: Where; sort?: string; limit?: number; depth?: number; page?: number; select?: Record<string, boolean> }
type Found<T> = { docs: T[]; page: number; totalPages: number; totalDocs: number }

/**
 * A setup preview link reads with overrideAccess (it has no user), which also
 * skips field-level read rules. These are the fields those rules keep from
 * anyone not signed in; drop them so a link holder never gets them.
 */
const SIGNED_IN_ONLY = new Set(['parentPassword', 'parentLinks', 'gaPropertyId'])
function withoutSignedInFields(collection: SiteCollection, doc: any): any {
  const strip = (v: any): any =>
    Array.isArray(v) ? v.map(strip) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).filter(([k]) => !SIGNED_IN_ONLY.has(k)).map(([k, x]) => [k, strip(x)])) : v
  if (collection === 'school-settings') return strip(doc)
  // An imported event's feed: only its name (the calendar address can be private).
  if (collection === 'events' && doc?.importedFrom && typeof doc.importedFrom === 'object')
    return { ...doc, importedFrom: { id: doc.importedFrom.id, name: doc.importedFrom.name } }
  return doc
}

async function query<T>(collection: SiteCollection, schoolId: number | string, opts: FindOpts, draft: boolean, user: any, viaLink = false, family = false): Promise<Found<T>> {
  const payload = await payloadClient()
  const mine: Where = { school: { equals: schoolId } }
  const res = await payload.find({
    collection,
    where: opts.where ? { and: [mine, opts.where] } : mine,
    sort: opts.sort,
    limit: opts.limit ?? 50,
    page: opts.page,
    depth: opts.depth ?? 1,
    ...(opts.select ? { select: opts.select as any } : {}),
    draft,
    user,
    // A setup preview link has no user; the school filter above still applies.
    overrideAccess: viaLink,
    context: { ...SITE_READ, ...(family ? FAMILY_READ : {}) },
  })
  const docs = viaLink ? res.docs.map((d) => withoutSignedInFields(collection, d)) : res.docs
  return { docs: docs as T[], page: res.page ?? 1, totalPages: res.totalPages ?? 1, totalDocs: res.totalDocs ?? res.docs.length }
}

/**
 * This school's content. Visitors' reads are cached per school (Thread H) so
 * a page view doesn't query the database each time; staff edits clear it
 * (src/cache/plugin.ts). An editor's preview always reads live, with drafts.
 */
async function findPage<T>(collection: SiteCollection, opts: FindOpts = {}): Promise<Found<T>> {
  const { user, draft, schoolId, viaLink } = await drafts()
  if (draft) return query<T>(collection, schoolId, opts, true, user, viaLink)
  return visitorPage<T>(collection, schoolId, opts)
}

/** What an anonymous visitor may see at one school, cached. Never drafts, whoever is asking. */
const visitorPage = <T>(collection: SiteCollection, schoolId: number | string, opts: FindOpts = {}): Promise<Found<T>> =>
  unstable_cache(
    () => query<T>(collection, schoolId, opts, false, null),
    [CACHE_VERSION, 'find', collection, String(schoolId), JSON.stringify(opts)],
    { tags: [schoolTag(schoolId)], revalidate: CACHE_SECONDS },
  )()

/** What a family with the school's app code may see: the same, plus parents-only items. Cached apart. */
const familyPage = <T>(collection: SiteCollection, schoolId: number | string, opts: FindOpts = {}): Promise<Found<T>> =>
  unstable_cache(
    () => query<T>(collection, schoolId, opts, false, null, false, true),
    [CACHE_VERSION, 'family', collection, String(schoolId), JSON.stringify(opts)],
    { tags: [schoolTag(schoolId)], revalidate: CACHE_SECONDS },
  )()

async function find<T>(collection: SiteCollection, opts: FindOpts = {}): Promise<T[]> {
  return (await findPage<T>(collection, opts)).docs
}

export const getSettings = cache(async (): Promise<Partial<SchoolSetting> & { schoolName: string }> => {
  const [docs, school] = await Promise.all([find<SchoolSetting>('school-settings', { limit: 1, depth: 1 }), currentSchool()])
  const s = docs[0]
  return { ...(s ?? {}), schoolName: s?.schoolName || school?.name || 'Our School' }
})

export const getPage = cache(async (slug: string) => {
  const docs = await find<Page>('pages', { where: { slug: { equals: slug } }, limit: 1, depth: 2 })
  return docs[0] ?? null
})

/** Whether the address being visited is a packet (src/packets), so the layout leaves out the site's menu and footer. */
export const onPacket = cache(async (): Promise<boolean> => {
  const path = ((await headers()).get('x-b61-path') ?? '').split('?')[0]
  const slug = path.match(/^\/([^/]+)\/?$/)?.[1]
  if (!slug) return false
  try {
    return Boolean((await getPage(decodeURIComponent(slug)))?.isPacket)
  } catch {
    return false
  }
})

// Not over yet: starts later today or after, or is still going (multi-day).
// "Now" is rounded to 15 minutes so the cached list is reused (an event may show up to 15 minutes after it ends).
const upcomingWhere = (): Where => {
  const now = quarterHour().getTime()
  const since = new Date(now - 6 * 3600 * 1000).toISOString()
  return { or: [{ startsAt: { greater_than_equal: since } }, { endsAt: { greater_than_equal: new Date(now).toISOString() } }] }
}

const bySlug = (slug: string): FindOpts => ({ where: { slug: { equals: slug } }, limit: 1 })
/** One public event or news post by its address. */
const publicBySlug = (slug: string): FindOpts => ({ where: { slug: { equals: slug }, audience: { equals: 'public' } }, limit: 1 })

const upcomingEvents = (limit?: number): FindOpts => ({ where: { and: [{ audience: { equals: 'public' } }, upcomingWhere()] }, sort: 'startsAt', limit })

export const getEvents = (opts: { limit?: number } = {}) => find<Event>('events', upcomingEvents(opts.limit))

const touching = (from: Date, to: Date): Where[] => [
  { startsAt: { less_than: to.toISOString() } },
  { or: [{ startsAt: { greater_than_equal: from.toISOString() } }, { endsAt: { greater_than_equal: from.toISOString() } }] },
]
const eventsBetween = (from: Date, to: Date): FindOpts => ({
  where: {
    and: [
      { audience: { equals: 'public' } },
      ...touching(from, to),
    ],
  },
  sort: 'startsAt',
  limit: 500,
  depth: 1,
})

/** Public events that touch the period from `from` to `to` (a month calendar). */
export const getEventsBetween = (from: Date, to: Date) => find<Event>('events', eventsBetween(from, to))

export async function getEvent(slug: string) {
  const docs = await find<Event>('events', publicBySlug(slug))
  return docs[0] ?? null
}

const newsWhere = (category?: number | string): Where => ({
  and: [{ audience: { equals: 'public' } }, ...(category ? [{ categories: { in: [category] } }] : [])],
})

export const getNews = (opts: { limit?: number; category?: number | string } = {}) =>
  find<News>('news', { where: newsWhere(opts.category), sort: '-date', limit: opts.limit })

/** How many news posts the News page lists per page. */
export const NEWS_PER_PAGE = 20

/** One page of public news (newest first), with the page count, for the News page's Previous / Next links. */
export const getNewsPage = (opts: NewsPageOpts = {}) => findPage<News>('news', newsPage(opts))

type NewsPageOpts = { page?: number; category?: number | string }
const newsPage = (opts: NewsPageOpts): FindOpts => ({ where: newsWhere(opts.category), sort: '-date', limit: NEWS_PER_PAGE, page: Math.max(1, opts.page ?? 1) })

/** This school's news categories, in the order staff dragged them. */
const NEWS_CATEGORIES: FindOpts = { sort: '_order', limit: 50, depth: 0 }
export const getNewsCategories = cache(() => find<NewsCategory>('news-categories', NEWS_CATEGORIES))

export async function getNewsPost(slug: string) {
  const docs = await find<News>('news', publicBySlug(slug))
  return docs[0] ?? null
}

/**
 * A school's programs: pages tagged "This page is a program", in their list
 * order. Each comes back with the page address and a card photo (the card
 * photo, else the first photo on the page).
 */
export type ProgramCard = { id: number | string; title: string; slug: string; href: string; grades?: string | null; summary?: string | null; image?: unknown; updatedAt?: string; meta?: any }
export async function getPrograms(limit = 50): Promise<ProgramCard[]> {
  // Only the card fields; the sections are read just for programs with no
  // card photo, to borrow the first photo on the page.
  const docs = await find<Page>('pages', {
    where: { isProgram: { equals: true } },
    sort: 'program.order',
    limit,
    depth: 1,
    select: { title: true, slug: true, program: true, updatedAt: true, meta: true },
  })
  const noPhoto = docs.filter((d) => !d.program?.image).map((d) => d.id)
  const photos = new Map<string, unknown>()
  if (noPhoto.length) {
    const full = await find<Page>('pages', { where: { id: { in: noPhoto } }, limit: noPhoto.length, depth: 1, select: { sections: true } })
    for (const d of full) photos.set(String(d.id), firstImage(d.sections ?? []))
  }
  return docs
    .sort((a, b) => (a.program?.order ?? 10) - (b.program?.order ?? 10) || a.title.localeCompare(b.title))
    .map((d) => ({
      id: d.id,
      title: d.title,
      slug: d.slug as string,
      href: d.slug === 'home' ? '/' : `/${d.slug}`,
      grades: d.program?.grades,
      summary: d.program?.summary,
      image: d.program?.image ?? photos.get(String(d.id)) ?? null,
      updatedAt: d.updatedAt,
      meta: (d as any).meta,
    }))
}

export const getStaff = (limit = 100) => find<Staff>('staff', { sort: '_order', limit })

/**
 * Announcements around now. The query uses 15-minute steps so it can be
 * cached; the exact Show from / Hide after times are checked in showingNow().
 */
const announcementsAround = (extra: Where[] = []): FindOpts => {
  const step = quarterHour().getTime()
  return {
    where: {
      and: [
        { startsAt: { less_than_equal: new Date(step + 900_000).toISOString() } },
        { or: [{ endsAt: { exists: false } }, { endsAt: { greater_than: new Date(step).toISOString() } }] },
        ...extra,
      ],
    },
    sort: '-startsAt',
    limit: 20,
    depth: 1,
  }
}

/** The ones showing at this moment, Urgent first, then Celebration, then Standard. */
function showingNow(docs: Announcement[]): Announcement[] {
  const now = Date.now()
  const rank = { urgent: 0, celebrate: 1, standard: 2 } as Record<string, number>
  return docs
    .filter((a) => new Date(a.startsAt).getTime() <= now && (!a.endsAt || new Date(a.endsAt).getTime() > now))
    .sort((a, b) => (rank[a.style] ?? 2) - (rank[b.style] ?? 2))
}

/** How many announcement bars show at once. */
const MAX_BARS = 3

/** Announcements showing right now: started, not yet ended. Urgent ones first; bars, then pop-ups. */
export const getAnnouncements = cache(async () => {
  const sorted = showingNow(await find<Announcement>('announcements', announcementsAround()))
  // Up to 3 bars, and a few pop-ups for the page to choose from (it shows one
  // at a time: the first that fits the page and the visitor hasn't closed).
  const bars = sorted.filter((a) => a.display !== 'popup').slice(0, MAX_BARS)
  const popups = sorted.filter((a) => a.display === 'popup').slice(0, 5)
  return [...bars, ...popups]
})

// ---------------------------------------------------------------------------
// The school app (src/app-api): the same reads, for the school whose app code
// came with the request instead of the one this website address belongs to.
// ---------------------------------------------------------------------------

const appSchools = unstable_cache(
  async (): Promise<School[]> => {
    const payload = await payloadClient()
    return (await payload.find({ collection: 'schools', where: { inApp: { equals: true } }, sort: 'name', pagination: false, depth: 0, overrideAccess: true })).docs
  },
  ['app-schools', CACHE_VERSION],
  { tags: [SCHOOLS_TAG], revalidate: CACHE_SECONDS },
)

/** The school with this app code, if its app is on. There is no way to list schools. */
export const getAppSchool = async (code: string, appOff = false): Promise<School | null> => {
  const on = (await appSchools()).find((s) => s.appCode && s.appCode === code)
  if (on || !appOff || !code) return on ?? null
  const payload = await payloadClient()
  return (await payload.find({ collection: 'schools', where: { appCode: { equals: code } }, limit: 1, depth: 0, overrideAccess: true })).docs[0] ?? null
}

/** What the app reads at one school, once the code has been checked. No cookies, sign-in or preview: always published. */
export const appReads = (schoolId: number | string) => {
  const list = async <T>(collection: SiteCollection, opts: FindOpts) => (await familyPage<T>(collection, schoolId, opts)).docs
  // News, events and announcements marked "Leave out of the school app".
  const inApp: Where = { hideFromApp: { not_equals: true } }
  const shown = (opts: FindOpts): FindOpts => ({ ...opts, where: opts.where ? { and: [inApp, opts.where] } : inApp })
  return {
    settings: async () => (await list<SchoolSetting>('school-settings', { limit: 1, depth: 1 }))[0] ?? null,
    // Bars only (Jay: never pop-ups), and not ones meant for particular website pages.
    announcements: async () =>
      showingNow(await list<Announcement>('announcements', announcementsAround([inApp, { display: { not_equals: 'popup' } }, { showOn: { not_equals: 'pages' } }]))),
    news: ({ grades = [], ...opts }: NewsPageOpts & { grades?: string[] }) => {
      const where: Where[] = [inApp]
      if (opts.category) where.push({ categories: { in: [opts.category] } })
      if (grades.length) where.push({ or: [{ grades: { exists: false } }, { grades: { in: grades } }] })
      return familyPage<News>('news', schoolId, { ...newsPage(opts), where: { and: where } })
    },
    newsPost: async (slug: string) => (await list<News>('news', shown(bySlug(slug))))[0] ?? null,
    /** Topics with something in the app: "Admissions" goes when its posts are left out. */
    newsCategories: async () => {
      const [all, posts] = await Promise.all([list<NewsCategory>('news-categories', NEWS_CATEGORIES), list<News>('news', shown({ limit: 1000, depth: 0, select: { categories: true } }))])
      const used = new Set(posts.flatMap((p) => (p.categories ?? []).map((c) => String(typeof c === 'object' ? c.id : c))))
      return all.filter((c) => used.has(String(c.id)))
    },
    upcomingEvents: () => list<Event>('events', shown({ where: upcomingWhere(), sort: 'startsAt', limit: 300 })),
    eventsBetween: (from: Date, to: Date) => list<Event>('events', shown({ ...eventsBetween(from, to), where: { and: touching(from, to) } })),
    event: async (slug: string) => (await list<Event>('events', shown(bySlug(slug))))[0] ?? null,
    staff: () => list<Staff>('staff', { sort: '_order', limit: 300 }),
  }
}

/**
 * The family calendar: public and parents-only items together. Parents-only items are
 * blocked for anonymous readers by the access rules, so this reads them server-side,
 * only after the page has checked the parent password.
 */
export async function getParentFeed() {
  const { payload, draft } = await drafts()
  const base: Where = draft ? {} : { _status: { equals: 'published' } }
  const [events, news] = await Promise.all([
    payload.find({ collection: 'events', where: await scoped({ and: [base, upcomingWhere()] }), sort: 'startsAt', limit: 20, draft, overrideAccess: true }),
    payload.find({ collection: 'news', where: await scoped(base), sort: '-date', limit: 20, draft, overrideAccess: true }),
  ])
  return { events: events.docs, news: news.docs }
}

/** An uploaded image as a URL (uploads are served by this same site). */
/** School settings > Parents > Parent resources, with pages and files filled in. Call only after the password check. */
export async function getParentResources() {
  const { payload, draft } = await drafts()
  const res = await payload.find({ collection: 'school-settings', where: await scoped(), limit: 1, depth: 1, draft, overrideAccess: true })
  return (res.docs[0]?.parentLinks ?? []).filter((g) => g.links?.length)
}

/** This school's parent password (server side only; never sent to the browser). */
export async function getParentPassword(): Promise<string | null> {
  const payload = await payloadClient()
  const res = await payload.find({ collection: 'school-settings', where: await scoped(), limit: 1, depth: 0, overrideAccess: true })
  return (res.docs[0] as any)?.parentPassword || (await demoSchool() ? DEMO_PARENT_PASSWORD : process.env.PARENT_PASSWORD) || null
}

/** The Schoolbox sales demo's parent password. It is printed on the page for anyone to use, so it must never open a real school's feed. */
const DEMO_PARENT_PASSWORD = 'banner'
const demoSchool = async () => {
  const school = await currentSchool()
  return school?.slug === 'schoolbox' && !school.domains?.length
}

/** The password to print beside the sign-in box: only on the Schoolbox demo, and only while it is still the demo's own. */
export async function shownParentPassword(): Promise<string | null> {
  return (await demoSchool()) && (await getParentPassword()) === DEMO_PARENT_PASSWORD ? DEMO_PARENT_PASSWORD : null
}

export function mediaUrl(media: number | Media | null | undefined, size?: 'thumbnail' | 'card' | 'wide' | 'hero' | 'social'): string | null {
  if (!media || typeof media === 'number') return null
  return (size && media.sizes?.[size]?.url) || media.url || null
}

export function formatDate(iso: string, opts: { withTime?: boolean } = {}) {
  const d = new Date(iso)
  const tz = process.env.SCHOOL_TIMEZONE || 'America/New_York'
  const date = d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: tz })
  if (!opts.withTime) return date
  const time = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz })
  return `${date} · ${time}`
}

/**
 * When an event happens, in words: "Fri, Nov 14 · 6:00 PM – 8:00 PM",
 * "Fri, Nov 14 (all day)", "Mon, Dec 21 – Fri, Jan 1".
 */
export function eventWhen(e: Pick<Event, 'startsAt' | 'endsAt' | 'allDay'>): string {
  const tz = process.env.SCHOOL_TIMEZONE || 'America/New_York'
  const day = (iso: string) => formatDate(iso)
  const time = (iso: string) => new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: tz })
  const sameDay = (a: string, b: string) => ymd(a, tz) === ymd(b, tz)
  if (e.allDay) {
    if (!e.endsAt || sameDay(e.startsAt, e.endsAt)) return `${day(e.startsAt)} (all day)`
    return `${day(e.startsAt)} – ${day(e.endsAt)}`
  }
  if (!e.endsAt) return formatDate(e.startsAt, { withTime: true })
  if (sameDay(e.startsAt, e.endsAt)) return `${formatDate(e.startsAt, { withTime: true })} – ${time(e.endsAt)}`
  return `${formatDate(e.startsAt, { withTime: true })} – ${formatDate(e.endsAt, { withTime: true })}`
}

/**
 * The address this school's pages should be known by: its first domain, or
 * (no domain yet) the address this request came in on.
 */
export async function siteOrigin(): Promise<string> {
  const school = await currentSchool()
  const own = school?.domains?.[0]?.domain
  if (own) return `https://${own.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`
  const h = await headers()
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost').split(',')[0].trim()
  const proto = (h.get('x-forwarded-proto') ?? (host.startsWith('localhost') ? 'http' : 'https')).split(',')[0].trim()
  return `${proto}://${host}`
}

/** True when search engines should stay away: the school says so, or this is a demo/preview address. */
export async function hiddenFromSearch(): Promise<boolean> {
  const [settings, school] = await Promise.all([getSettings(), currentSchool()])
  if ((settings as any).hideFromSearch) return true
  const h = await headers()
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? '').split(',')[0].trim().split(':')[0]
  const ownDomains = (school?.domains ?? []).map((d) => d.domain?.toLowerCase())
  if (ownDomains.includes(host.toLowerCase())) return false
  return isPlatformHost(host) || ownDomains.length === 0
}

/**
 * Banner 61's own addresses for the platform (demos, previews, the editor):
 * never a school's site, so never indexed. PLATFORM_HOSTS (comma-separated)
 * adds more; websites.banner61.com is the main one.
 */
export function isPlatformHost(host: string): boolean {
  const h = host.toLowerCase()
  const extra = (process.env.PLATFORM_HOSTS ?? '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean)
  return /(\.vercel\.app|\.railway\.app|^localhost|^127\.)/.test(h) || h === 'websites.banner61.com' || extra.includes(h)
}

/** A redirect this school set up for an old address, if any. Cached (every missing page checks it). */
export async function findRedirect(path: string): Promise<{ to: string; permanent: boolean } | null> {
  const schoolId = (await currentSchool())?.id ?? -1
  return unstable_cache(
    async () => {
      const payload = await payloadClient()
      const res = await payload.find({
        collection: 'redirects',
        where: { and: [{ school: { equals: schoolId } }, { from: { equals: path } }] },
        limit: 1,
        depth: 1,
        overrideAccess: true,
      })
      const r: any = res.docs[0]
      if (!r) return null
      let to: string | null = null
      if (r.to?.type === 'custom') to = r.to.url || null
      else if (r.to?.reference?.value && typeof r.to.reference.value === 'object') {
        const { pathFor } = await import('@/seo/config')
        to = pathFor(r.to.reference.relationTo, r.to.reference.value)
      }
      return to ? { to, permanent: r.type !== '302' } : null
    },
    [CACHE_VERSION, 'redirect', String(schoolId), path],
    { tags: [schoolTag(schoolId)], revalidate: CACHE_SECONDS },
  )()
}

const DEMO_SCHOOLS = new Set(['cedar-ridge', 'harbor-oaks', 'schoolbox'])
const DEMO_SAMPLE_PAGES = /^\/(home-(heritage|warm|bold)|elements|layout-ideas.*|more-layout-ideas|features)$/

/** Site search: this school's published pages, programs, events and news. */
export async function searchSite(q: string, limit = 30) {
  const term = q.trim().slice(0, 100)
  if (term.length < 2) return []
  const payload = await payloadClient()
  const words = term.split(/\s+/).filter((w) => w.length > 1).slice(0, 6)
  const res = await payload.find({
    collection: 'search',
    where: await scoped({
      and: words.map((w): Where => ({ or: [{ title: { like: w } }, { text: { like: w } }] as Where[] })),
    }),
    sort: 'priority',
    limit,
    depth: 0,
    overrideAccess: true,
  })
  const t = term.toLowerCase()
  // The demo schools' sample pages (one home page per theme, the Element library, Layout ideas)
  // and the Launch Site features page are for school leaders and us, not part of the school's site, so search leaves them out.
  const samples = DEMO_SCHOOLS.has((await currentSchool())?.slug ?? '') ? DEMO_SAMPLE_PAGES : null
  const docs = (res.docs as any[]).filter((d) => !samples?.test(d.url ?? ''))
  // Title matches first, then the plugin's priority (pages, programs, events, news).
  return docs.sort((a, b) => Number(!String(a.title).toLowerCase().includes(t)) - Number(!String(b.title).toLowerCase().includes(t)))
}

/** This school's subscribe feed address (with ?school= on a shared demo address). */
export async function calendarFeedUrl(): Promise<string> {
  const [origin, school] = await Promise.all([siteOrigin(), currentSchool()])
  const own = (school?.domains ?? []).length > 0
  return `${origin}/calendar.ics${!own && school?.slug ? `?school=${encodeURIComponent(school.slug)}` : ''}`
}
