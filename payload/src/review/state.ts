import { sql } from '@payloadcms/db-postgres'
import type { Payload, PayloadRequest } from 'payload'
import { idOf, isB61Admin, roleAt } from '../access'
import { twoFactorPending } from '../users/two-factor-rules'

/*
 * Review mode: while a Schoolbox school is in Review, its own people get a
 * short, guided editor (their pages, a "looks good" tick on each, and what to
 * do next) in place of the full one. Banner 61 keeps the full editor.
 *
 * What it needs is kept on the school (`schools.review`, Banner 61 only):
 *   by       when to finish, from Base Camp (ISO)
 *   site     their Your site page in Base Camp
 *   checked  { [page id]: { at, by } }
 * Not on the pages: a tick there would be a page edit, with a version and an
 * autosave of its own, and would go live with the page.
 */

export type ReviewData = { by?: string; site?: string; checked?: Record<string, { at: string; by: string | number }> }
export type ReviewPage = { id: number | string; title: string; checked: boolean }

/** Whether this person gets the review editor at this school. */
export function reviewing(user: any, school: any): boolean {
  return Boolean(user) && !isB61Admin(user) && !twoFactorPending(user) && school?.setupStage === 'review' && roleAt(user, school.id) != null
}

/** The school's pages, Home first, then in the order they were made. */
export async function reviewPages(payload: Payload, school: any): Promise<ReviewPage[]> {
  const { docs } = await payload.find({
    collection: 'pages',
    where: { school: { equals: school.id } },
    draft: true,
    depth: 0,
    pagination: false,
    sort: 'id',
    overrideAccess: true,
    select: { title: true, slug: true },
  })
  const checked = (school.review as ReviewData | null)?.checked ?? {}
  return docs
    .map((p: any) => ({ id: p.id, title: p.title || 'Untitled page', home: p.slug === 'home', checked: Boolean(checked[String(p.id)]) }))
    .sort((a, b) => Number(b.home) - Number(a.home))
    .map(({ home: _home, ...p }) => p)
}

/** "January 25", or null when there is no date or it has passed. */
export function finishBy(review: ReviewData | null | undefined, now = Date.now()): string | null {
  const at = review?.by ? Date.parse(review.by) : NaN
  if (!Number.isFinite(at) || at <= now) return null
  return new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', timeZone: process.env.SCHOOL_TIMEZONE || 'America/New_York' }).format(new Date(at))
}

/** The school's own page in Base Camp; any other address is refused. */
export function yourSiteUrl(v: unknown): string | null {
  if (typeof v !== 'string' || v.length > 500) return null
  try {
    const url = new URL(v)
    return url.origin === 'https://basecamp.banner61.com' && !url.username && url.pathname.startsWith('/projects/portal/') ? url.href : null
  } catch {
    return null
  }
}

type Db = { drizzle: { execute: (q: unknown) => Promise<unknown> } }
const db = (payload: Payload) => (payload.db as unknown as Db).drizzle

/** Ticks or unticks one page. One statement, so two people ticking at once both count. */
export async function setChecked(payload: Payload, school: number | string, page: number | string, by: number | string, on: boolean) {
  const key = String(page)
  const was = sql`coalesce(review->'checked', '{}'::jsonb)`
  const next = on
    ? sql`${was} || jsonb_build_object(${key}::text, ${JSON.stringify({ at: new Date().toISOString(), by })}::jsonb)`
    : sql`${was} - ${key}::text`
  await db(payload).execute(sql`update schools set review = coalesce(review, '{}'::jsonb) || jsonb_build_object('checked', ${next}) where id = ${school}`)
}

/** What Base Camp sends when it shares the drafts. Anything missing or odd is left as it was. */
export async function saveShared(payload: Payload, school: number | string, body: { editBy?: unknown; portalUrl?: unknown }) {
  const add: ReviewData = {}
  if (typeof body.editBy === 'number' && Number.isFinite(body.editBy) && Math.abs(body.editBy) < 8.64e15) add.by = new Date(body.editBy).toISOString()
  const site = yourSiteUrl(body.portalUrl)
  if (site) add.site = site
  if (!Object.keys(add).length) return
  await db(payload).execute(sql`update schools set review = coalesce(review, '{}'::jsonb) || ${JSON.stringify(add)}::jsonb where id = ${school}`)
}

/** Which of these schools are in Review. Looked up once per request. */
const lookups = new WeakMap<object, Map<string, Promise<Set<string>>>>()
export function schoolsInReview(req: PayloadRequest, ids: unknown[]): Promise<Set<string>> {
  const list = [...new Set(ids.map(idOf).filter((id): id is number | string => id != null))]
  if (!list.length) return Promise.resolve(new Set())
  const mine = lookups.get(req) ?? new Map<string, Promise<Set<string>>>()
  lookups.set(req, mine)
  const key = list.map(String).sort().join(',')
  let found = mine.get(key)
  if (!found) {
    found = req.payload
      .find({
        collection: 'schools',
        where: { and: [{ id: { in: list } }, { setupStage: { equals: 'review' } }] },
        depth: 0,
        pagination: false,
        overrideAccess: true,
        select: { name: true },
      })
      .then((r) => new Set(r.docs.map((d) => String(d.id))))
    mine.set(key, found)
  }
  return found
}
