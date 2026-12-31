import type { NextRequest } from 'next/server'
import { monthGrid, isMonth, zoned } from '@/events/time'
import { appReads, getAppSchool, payloadClient } from '@/lib/data'
import type { School } from '@/payload-types'
import { cleanGrades, forGrades } from '@/school/grades'
import { classes } from './classes'
import { tidyCode } from './code'
import { connectAlert } from './connect-alert'
import { family } from './family'
import { pagesWithForms } from './forms'
import * as shape from './shape'
import { thisWeek } from './this-week'
import { requestOrigin, urlsFor } from './urls'

/*
 * The school app's connection.
 *
 * Every read needs the school's app code (Authorization: School K7QM3XVP),
 * which the school gives its families; the code is also what says which
 * school. A wrong code, a changed one, or a school whose app is off all
 * answer the same 401. Nothing lists the schools.
 *
 *   GET /api/app/v1                 name, logo, colors, contact, links, Parent resources, grades
 *   GET /api/app/v1/announcements   bars showing right now, urgent first
 *   GET /api/app/v1/news            ?page=2 &category=<slug>
 *   GET /api/app/v1/news/<slug>
 *   GET /api/app/v1/events          upcoming, or ?month=2026-11
 *   GET /api/app/v1/events/<slug>
 *   GET /api/app/v1/this-week       the weekly message, from Banner Connect
 *   GET /api/app/v1/staff
 *     news, events, announcements and this-week take ?grades=k,g2: those plus whole-school items.
 *   POST   /api/app/v1/family/code     { email }: email this parent a code
 *   POST   /api/app/v1/family/sign-in  { email, code }: { token } for this phone
 *   POST   /api/app/v1/family/answer   { family, id, said }: sign a slip, take a spot, mark done; 422 with a message to show when it can't be
 *   GET    /api/app/v1/family          the parent's children and To Do, with the token in X-Family-Token; 403 when signed out
 *   DELETE /api/app/v1/family          sign out
 *   GET    /api/app/v1/classes          signed out: whether the school has classes, and where teachers post; signed in: their children's class posts, ?before=<time>
 *   POST   /api/app/v1/classes/react    { post, face }: one emoji a parent; null takes it back
 *   POST   /api/app/v1/classes/comment  { post, body }; DELETE { comment } takes back their own
 *   GET    /api/app/v1/classes/events   what's on their children's class calendars, and the children's grades
 *   GET    /api/app/v1/classes/messages  their children's teachers; ?with=<teacher> opens one conversation and marks it read
 *   POST   /api/app/v1/classes/messages  { to, body }
 *   POST   /api/app/v1/alert           { id }: Banner Connect sent or changed an urgent alert; we go and read it (connect-alert.ts)
 *   GET    /api/app/v1/forms           published pages that hold a form, for Banner Connect's list; also when the app is off (forms.ts)
 *   POST   /api/app/v1/device       { token, platform, grades }: send this phone urgent alerts
 *   DELETE /api/app/v1/device       { token }: stop (no code needed; the token is the phone's own)
 *
 * Published items only, whoever is asking, never drafts. Parents-only news and
 * events are included: that is what the code is for.
 */

const json = (body: unknown, status = 200) =>
  // Never kept by a browser, phone or CDN: the address is the same for every school.
  Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } })
const notFound = () => json({ error: 'not_found' }, 404)

const schoolFor = async (req: NextRequest, appOff = false) => {
  const code = /^School\s+(\S+)$/i.exec(req.headers.get('authorization') ?? '')?.[1]
  return code ? getAppSchool(tidyCode(code), appOff) : null
}

export async function appApi(req: NextRequest, path: string[]): Promise<Response> {
  const [kind, item, ...rest] = path
  // Banner Connect asks for these, not a phone, so a school whose app is off still answers.
  const forms = kind === 'forms' && !item
  const school = await schoolFor(req, forms)
  if (!school) return json({ error: 'code' }, 401)
  if (rest.length) return notFound()
  if (forms) return json({ pages: await pagesWithForms(await payloadClient(), school) })
  const u = urlsFor(school, requestOrigin(req))
  const read = appReads(school.id)
  const query = req.nextUrl.searchParams
  const grades = cleanGrades((query.get('grades') ?? '').split(','))

  if (!kind) return json(shape.config(school, (await read.settings()) ?? {}, u))

  if (kind === 'announcements' && !item) {
    const bars = (await read.announcements()).filter((a) => forGrades(a.grades, grades)).slice(0, 3)
    return json({ announcements: bars.map((a) => shape.announcement(a, u)) })
  }

  if (kind === 'this-week' && !item)
    try {
      return json({ thisWeek: await thisWeek(school, grades) })
    } catch (err) {
      console.error('this-week:', err instanceof Error ? err.message : err)
      return json({ error: 'later' }, 502)
    }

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
    const found = await read.news({ page, category: category?.id, grades })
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
    return json({ events: events.filter((e) => forGrades(e.grades, grades)).map((e) => shape.eventCard(e, u)) })
  }

  return notFound()
}

const PARENTS = { family, classes }
/** The parts that belong to a signed-in parent, passed on to Banner Connect. */
export const isParents = (kind: string | undefined): kind is keyof typeof PARENTS => kind !== undefined && Object.hasOwn(PARENTS, kind)

export async function parentApi(req: NextRequest, kind: keyof typeof PARENTS, path: string[]): Promise<Response> {
  const school = await schoolFor(req)
  if (!school) return json({ error: 'code' }, 401)
  const found = path.length < 2 ? await PARENTS[kind](req, school, path[0] ?? '') : null
  return found ? json(found.body, found.status) : notFound()
}

const TOKEN = /^Expo(nent)?PushToken\[[\w-]{10,100}\]$/
/** Far more phones than any school has families; stops one code from filling the table. */
const MAX_PHONES = 5000

const body = async (req: NextRequest) => {
  const text = await req.text().catch(() => '')
  if (text.length > 2000) return null
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

/** Banner Connect says one of its urgent alerts is new or changed. */
export async function alertChanged(req: NextRequest): Promise<Response> {
  // Also when the school's app is off: the bar is on its website too, and has to come down.
  const school = await schoolFor(req, true)
  if (!school) return json({ error: 'code' }, 401)
  const answer = await connectAlert(school, (await body(req))?.id)
  return json(answer.body, answer.status)
}

/** Turn on urgent alerts for a phone, or update its school and grades. */
export async function registerDevice(req: NextRequest): Promise<Response> {
  const school: School | null = await schoolFor(req)
  if (!school) return json({ error: 'code' }, 401)
  const b = await body(req)
  if (typeof b?.token !== 'string' || !TOKEN.test(b.token)) return json({ error: 'token' }, 400)
  const payload = await payloadClient()
  const data = { school: school.id, platform: b.platform === 'android' ? 'android' : 'ios', grades: cleanGrades(b.grades), lastSeen: new Date().toISOString() } as any
  const mine = { token: { equals: b.token } }
  const update = async () => (await payload.update({ collection: 'app-devices', where: mine, data, overrideAccess: true })).docs.length > 0
  if (await update()) return json({ ok: true })
  const { totalDocs } = await payload.count({ collection: 'app-devices', where: { school: { equals: school.id } }, overrideAccess: true })
  if (totalDocs >= MAX_PHONES) return json({ error: 'full' }, 429)
  try {
    await payload.create({ collection: 'app-devices', data: { token: b.token, ...data }, overrideAccess: true })
  } catch (err) {
    // The app asked twice at once and the other one made it.
    if (!(await update())) throw err
  }
  return json({ ok: true })
}

export async function removeDevice(req: NextRequest): Promise<Response> {
  const b = await body(req)
  if (typeof b?.token !== 'string' || !TOKEN.test(b.token)) return json({ error: 'token' }, 400)
  const payload = await payloadClient()
  await payload.delete({ collection: 'app-devices', where: { token: { equals: b.token } }, overrideAccess: true })
  return json({ ok: true })
}
