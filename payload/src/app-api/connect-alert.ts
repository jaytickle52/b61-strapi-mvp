import { sql } from '@payloadcms/db-postgres'
import { createLocalReq, type Payload, type PayloadRequest } from 'payload'
import { noticeState } from '@/announcements/status'
import { clearTag } from '@/cache/plugin'
import { schoolTag } from '@/cache/tags'
import type { Announcement, School } from '@/payload-types'
import { payloadClient } from '@/lib/data'
import { cleanGrades } from '@/school/grades'
import { alertsOn, lastConnectAlert } from './push'
import { bannerConnect, ours } from './this-week'

/*
 * Urgent alerts written in Banner Connect (src/lib/alerts in
 * jaytickle52/banner-connect-app), shown here as an Urgent bar, which the
 * school app shows too and which alerts phones, once (push.ts).
 *
 * Every parent has the app code, so a request carrying it can't be trusted to
 * say what an alert says. It only names one: we go and read it from Banner
 * Connect ourselves, at the address we already know, for this school. Anyone
 * else asking only makes us look again at what the school really sent.
 *
 * Each change there has a higher version, and each version is used once. One
 * that was taken down or deleted here is never put back.
 */

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
type Sent = { version: number; title: string; message: string; grades: string[]; startsAt: string; endsAt: string | null; down: boolean; posted: boolean }
type Result = { status: number; body: unknown }
const no = (status: number, error: string): Result => ({ status, body: { error } })

function read(raw: any): Sent | null {
  const date = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v))
  const a = raw?.alert
  if (!a || !Number.isInteger(a.version) || typeof a.title !== 'string' || !a.title.trim() || typeof a.message !== 'string' || !Array.isArray(a.grades) || !date(a.startsAt) || !(a.endsAt === null || date(a.endsAt))) return null
  return { version: a.version, title: a.title.slice(0, 80), message: a.message.slice(0, 200), grades: cleanGrades(ours(a.grades.map(String))), startsAt: a.startsAt, endsAt: a.endsAt, down: a.down === true, posted: a.posted === true }
}

/** What Banner Connect has now, or what to answer when it can't say. */
async function ask(school: School, id: string): Promise<Sent | Result> {
  try {
    const res = await fetch(`${bannerConnect()}/api/app/alert/${school.sharedId}/${id}`, { headers: { Authorization: `School ${school.appCode}` }, signal: AbortSignal.timeout(6000), cache: 'no-store' })
    if (res.status === 401) return no(409, 'off')
    if (res.status === 404) return no(404, 'not_found')
    return (res.ok && read(await res.json())) || no(502, 'later')
  } catch (err) {
    console.error('connect-alert:', err instanceof Error ? err.name : 'no answer')
    return no(502, 'later')
  }
}

export async function connectAlert(school: School, id: unknown): Promise<Result> {
  if (typeof id !== 'string' || !UUID.test(id)) return no(404, 'not_found')
  if (!school.sharedId) return no(409, 'off')
  const payload = await payloadClient()
  // Before taking a lock, so made-up IDs never hold one.
  const first = await ask(school, id)
  if ('status' in first) return first
  let doc: Announcement | null = await find(payload, school.id, id)
  let version = first.version
  if ((doc?.connectVersion ?? 0) < first.version) {
    const used = await use(payload, school, id)
    if ('status' in used) return used
    ;({ doc, version } = used)
    // The save's own clearing is skipped when someone had a draft open, and runs before others can see the change.
    clearTag(schoolTag(school.id))
  }
  const showing = Boolean(doc) && noticeState({ published: doc!._status === 'published', startsAt: doc!.startsAt, endsAt: doc!.endsAt }) === 'showing'
  const phones = school.inApp && alertsOn() ? await lastConnectAlert(payload, id, school.id) : null
  return { status: 200, body: { version, showing, endsAt: doc?.endsAt ?? null, phones: phones ? { sent: phones.sent ?? 0, status: phones.status } : null } }
}

const find = async (payload: Payload, school: number, connectId: string, req?: PayloadRequest) =>
  (await payload.find({ collection: 'announcements', where: { and: [{ connectId: { equals: connectId } }, { school: { equals: school } }] }, limit: 1, depth: 0, draft: false, overrideAccess: true, req })).docs[0] ?? null

/**
 * One at a time for each alert, and read again once it's our turn. So what we
 * save is always the newest, and nothing older can land on top of it.
 */
async function use(payload: Payload, school: School, id: string): Promise<{ doc: Announcement | null; version: number } | Result> {
  const db = payload.db as any
  const transactionID = await db.beginTransaction()
  try {
    const req = await createLocalReq({ req: { transactionID } as any }, payload)
    await db.sessions[transactionID].db.execute(sql`select pg_advisory_xact_lock(hashtext('connect-alert'), hashtext(${id}::text))`)
    const sent = await ask(school, id)
    const result = 'status' in sent ? sent : { doc: await save(payload, school, id, sent, req), version: sent.version }
    await db.commitTransaction(transactionID)
    return result
  } catch (err) {
    await db.rollbackTransaction(transactionID)
    throw err
  }
}

async function save(payload: Payload, school: School, connectId: string, sent: Sent, req: PayloadRequest): Promise<Announcement | null> {
  const had = await find(payload, school.id, connectId, req)
  if (had && (had.connectVersion ?? 0) >= sent.version) return had
  // Every field that matters, each time: a save starts from the latest draft, which may hold someone's unfinished changes.
  const data = {
    title: sent.title,
    message: sent.message || null,
    grades: sent.grades as Announcement['grades'],
    // Never ahead of our own clock, or it would count as scheduled and phones would stay quiet.
    startsAt: new Date(Math.min(Date.parse(sent.startsAt), Date.now())).toISOString(),
    endsAt: sent.endsAt,
    button: { label: null, link: { type: 'page' as const, page: null, document: null, url: null } },
    display: 'bar' as const,
    style: 'urgent' as const,
    showOn: 'all' as const,
    pages: [],
    dismissible: true,
    hideFromApp: false,
    alertPhones: true,
    connectId,
    connectVersion: sent.version,
  }
  if (had) {
    // Taken down here: only note that we've seen the change.
    const _status = sent.down || had._status !== 'published' ? ('draft' as const) : ('published' as const)
    return payload.update({ collection: 'announcements', id: had.id, data: { ...data, _status }, depth: 0, overrideAccess: true, req })
  }
  // Never went up, or was deleted here.
  if (sent.down || sent.posted) return null
  return payload.create({ collection: 'announcements', data: { ...data, school: school.id, _status: 'published' }, depth: 0, overrideAccess: true, req })
}
