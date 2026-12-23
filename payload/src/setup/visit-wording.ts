import type { Payload } from 'payload'
import type { School } from '../payload-types'

/*
 * "Families schedule a visit, never a tour" (Jay, 23 Dec 2026), for content
 * made before the rule. Runs on every build and does nothing once applied.
 * "Tour" is out as a verb too: families visit, or walk the campus.
 */

type Ctx = { overrideAccess: true; context: Record<string, unknown> }
const quiet: Ctx = { overrideAccess: true, context: { b61AllowDelete: true, b61Demo: true } }

/** Rewrites every string in a value; returns the same object when nothing changed. */
function reword<T>(value: T, swap: (s: string) => string): T {
  if (typeof value === 'string') return swap(value) as T
  if (Array.isArray(value)) {
    const out = value.map((v) => reword(v, swap))
    return (out.some((v, i) => v !== value[i]) ? out : value) as T
  }
  if (!value || typeof value !== 'object') return value
  let changed = false
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(value)) {
    out[k] = k === 'id' ? v : reword(v, swap)
    if (out[k] !== v) changed = true
  }
  return (changed ? out : value) as T
}

const swapper = (pairs: [string, string][]) => (s: string) => pairs.reduce((t, [a, b]) => t.split(a).join(b), s)

const OLD = 'schedule-a-tour'
const NEW = 'schedule-a-visit'
const FORM: [string, string][] = [
  ['Tour request', 'Visit request'],
  ['tour request', 'visit request'],
  ['Request a tour', 'Request a visit'],
  ['a time for your tour', 'a time for your visit'],
]

/**
 * Every school: the standard visit page and form we made for it. Only our own
 * starting words change; the old address redirects to the new one.
 */
export async function visitWordingForStandardForms(payload: Payload) {
  const schools = (await payload.find({ collection: 'schools', pagination: false, depth: 0, overrideAccess: true })).docs
  for (const school of schools) {
    const mine = { school: { equals: school.id } }
    const forms = (await payload.find({ collection: 'forms', where: { and: [mine, { title: { equals: 'Tour request' } }] }, pagination: false, depth: 0, overrideAccess: true })).docs as any[]
    for (const f of forms) {
      const { id, title, submitButtonLabel, confirmationMessage, emails } = f
      await payload.update({ collection: 'forms', id, data: reword({ title, submitButtonLabel, confirmationMessage, emails }, swapper(FORM)) as any, ...quiet })
    }

    const pages = (await payload.find({ collection: 'pages', where: { and: [mine, { slug: { in: [OLD, NEW] } }] }, pagination: false, depth: 0, draft: true, overrideAccess: true })).docs as any[]
    const page = pages.find((p) => p.slug === OLD)
    if (!page || pages.some((p) => p.slug === NEW)) continue
    const swap = swapper([['Schedule a tour', 'Schedule a visit']])
    const draft = page._status === 'draft'
    await payload.update({
      collection: 'pages',
      id: page.id,
      data: { slug: NEW, generateSlug: false, title: swap(page.title), meta: reword(page.meta, swap), ...(draft ? {} : { _status: 'published' }) } as any,
      draft,
      ...quiet,
    })
    const from = `/${OLD}`
    const has = await payload.count({ collection: 'redirects', where: { and: [mine, { from: { equals: from } }] }, overrideAccess: true })
    if (!has.totalDocs)
      await payload.create({ collection: 'redirects', data: { school: school.id, from, to: { type: 'reference', reference: { relationTo: 'pages', value: page.id } }, type: '301' } as any, ...quiet })
    payload.logger.info(`[b61] "Schedule a visit" wording set for ${school.name}`)
  }
}

const DEMO_WORDS: [string, string][] = [
  [`/${OLD}`, `/${NEW}`],
  ['Schedule a tour of', 'Schedule a visit to'],
  ['Schedule a tour', 'Schedule a visit'],
  ['Call to book a tour', 'Call to schedule a visit'],
  ['Tours Tuesday', 'Visits Tuesday'],
  ['Tours run', 'Visits run'],
  ['Tours, directions', 'Times, directions'],
  ['gives every tour himself', 'hosts every visit himself'],
  ['gives every tour personally', 'hosts every visit personally'],
  ['Summer Campus Tours', 'Summer Visit Days'],
  ['summer-tours', 'summer-visit-days'],
]
/** What the first pass left: "tour" for what happens during a visit. */
const LEFTOVERS: [string, string][] = [
  ['Tour the campus', 'Walk the campus'],
  ['Tour classrooms', 'Visit classrooms'],
]
const RENAME: [string, string][] = [
  ['Hourglass Christian School', 'Banner Christian School'],
  ['hourglasschristianschool', 'bannerchristianschool'],
  ['hourglass.example', 'bannerchristian.example'],
  ['Hourglass', 'Banner Christian'],
]

/**
 * A demo school's own content, once (while its header button still says
 * "Schedule a tour"); after that, only the few leftovers above. The Schoolbox demo also becomes Banner Christian School.
 * Items whose words change are published with their latest edits.
 */
export async function visitWordingForDemo(payload: Payload, school: School) {
  const mine = { school: { equals: school.id } }
  const settings = (await payload.find({ collection: 'school-settings', where: mine, limit: 1, depth: 0, draft: true, overrideAccess: true })).docs[0] as any
  if (!settings) return
  const first = settings.headerButton?.label === 'Schedule a tour'
  const swap = swapper([...LEFTOVERS, ...(first ? DEMO_WORDS : []), ...(first && school.slug === 'schoolbox' ? RENAME : [])])
  // First: search entries store the school's name as each item is saved below.
  if (first && school.slug === 'schoolbox') await payload.update({ collection: 'schools', id: school.id, data: { name: swap(school.name) }, ...quiet })
  for (const collection of ['pages', 'staff', 'events', 'news', 'announcements', 'forms'] as const) {
    const versioned = collection !== 'forms'
    const docs = (await payload.find({ collection, where: mine, pagination: false, depth: 0, overrideAccess: true, ...(versioned ? { draft: true } : {}) })).docs as any[]
    for (const doc of docs) {
      const data: any = {}
      for (const [k, v] of Object.entries(doc)) {
        const next = reword(v, swap)
        if (next !== v) data[k] = next
      }
      if (!Object.keys(data).length) continue
      await payload.update({ collection, id: doc.id, data: { ...(versioned ? doc : {}), ...data, ...(versioned ? { _status: 'published' } : {}) }, ...quiet })
    }
  }
  if (!first) return
  // Last: its header button is what marks this as done, so a build that stops part way starts over.
  const next: any = {}
  for (const [k, v] of Object.entries(settings)) {
    const w = reword(v, swap)
    if (w !== v) next[k] = w
  }
  await payload.update({ collection: 'school-settings', id: settings.id, data: { ...settings, ...next, _status: 'published' }, ...quiet })
  payload.logger.info(`[b61] Visit wording${school.slug === 'schoolbox' ? ' and new name' : ''} set for the ${school.slug} demo`)
}
