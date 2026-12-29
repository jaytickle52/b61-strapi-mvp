import type { NextRequest } from 'next/server'
import { monthGrid, isMonth, zoned } from '@/events/time'
import { appReads, getAppSchool, getAppSchools } from '@/lib/data'
import * as shape from './shape'
import { requestOrigin, urlsFor } from './urls'

/*
 * The school app's read-only connection (thread I1).
 *
 *   GET /api/app/v1                          schools in the app (the school picker)
 *   GET /api/app/v1/<school>                 name, logo, colors, fonts, contact, links
 *   GET /api/app/v1/<school>/announcements   bars showing right now, urgent first
 *   GET /api/app/v1/<school>/news            ?page=2 &category=<slug>
 *   GET /api/app/v1/<school>/news/<slug>
 *   GET /api/app/v1/<school>/events          upcoming, or ?month=2026-11
 *   GET /api/app/v1/<school>/events/<slug>
 *   GET /api/app/v1/<school>/staff
 *
 * Always reads as an anonymous visitor, whoever is asking: published items
 * only, never parents-only news or events. A school answers only while its
 * "Show in the school app" box is ticked (Banner 61 > Schools).
 */

const json = (body: unknown, status = 200) =>
  Response.json(body, {
    status,
    headers: { 'Cache-Control': status === 200 ? 'public, max-age=60' : 'no-store', 'X-Robots-Tag': 'noindex' },
  })
const notFound = () => json({ error: 'not_found' }, 404)

export async function appApi(req: NextRequest, path: string[]): Promise<Response> {
  const origin = requestOrigin(req)
  const [slug, kind, item, ...rest] = path
  if (rest.length) return notFound()

  if (!slug) {
    const schools = await getAppSchools()
    const cards = await Promise.all(
      schools.map(async (s) => shape.schoolCard(s, (await appReads(s.id).settings()) ?? undefined, urlsFor(s, origin))),
    )
    return json({ schools: cards.sort((a, b) => a.name.localeCompare(b.name)) })
  }

  const school = await getAppSchool(slug)
  if (!school) return notFound()
  const u = urlsFor(school, origin)
  const read = appReads(school.id)
  const query = req.nextUrl.searchParams

  if (!kind) return json(shape.config(school, (await read.settings()) ?? {}, u))

  if (kind === 'announcements' && !item) return json({ announcements: (await read.announcements()).map((a) => shape.announcement(a, u)) })

  if (kind === 'staff' && !item) return json({ staff: (await read.staff()).map((p) => shape.staffCard(p, u)) })

  if (kind === 'news') {
    if (item) {
      const post = await read.newsPost(item)
      return post ? json(shape.newsPost(post, u)) : notFound()
    }
    const categories = await read.newsCategories()
    const wanted = query.get('category')
    const category = wanted ? categories.find((c) => c.slug === wanted) : undefined
    if (wanted && !category) return notFound()
    const page = Math.min(Math.max(1, Math.floor(Number(query.get('page')) || 1)), 1000)
    const found = await read.news({ page, category: category?.id })
    return json({
      news: found.docs.map((n) => shape.newsCard(n, u)),
      page: found.page,
      totalPages: found.totalPages,
      categories: categories.map((c) => ({ slug: c.slug, name: c.name })),
    })
  }

  if (kind === 'events') {
    if (item) {
      const event = await read.event(item)
      return event ? json(shape.eventDetail(event, u)) : notFound()
    }
    const month = query.get('month')
    if (month && !(isMonth(month) && /^20/.test(month))) return json({ error: 'bad_month' }, 400)
    const events = month
      ? await read.eventsBetween(zoned(`${month}-01`), zoned(`${monthGrid(month).nextMonth}-01`))
      : await read.upcomingEvents()
    return json({ events: events.map((e) => shape.eventCard(e, u)) })
  }

  return notFound()
}
