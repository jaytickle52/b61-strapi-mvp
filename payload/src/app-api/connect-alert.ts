import type { Payload } from 'payload'
import type { Announcement, School } from '@/payload-types'
import { payloadClient } from '@/lib/data'
import { cleanGrades } from '@/school/grades'
import { alertsOn, devicesFor } from './push'
import { bannerConnect, ours } from './this-week'

/*
 * Urgent alerts written in Banner Connect (src/lib/alerts in
 * jaytickle52/banner-connect-app), shown here as an Urgent bar, which the
 * school app shows too and which alerts phones like any other (push.ts).
 *
 * Every parent has the app code, so a request carrying it can't be trusted to
 * say what an alert says. It only names one: we go and read it from Banner
 * Connect ourselves, at the address we already know, for this school. Anyone
 * else asking only makes us look again at what the school really sent.
 *
 * Each change there has a higher version, and each version is used once. So
 * asking again never puts back a bar that someone here took down.
 */

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/
type Sent = { version: number; title: string; message: string; grades: string[]; startsAt: string; endsAt: string | null; down: boolean }
type Result = { status: number; body: unknown }

const later: Result = { status: 502, body: { error: 'later' } }

function read(raw: any): Sent | null {
  const date = (v: unknown) => typeof v === 'string' && !Number.isNaN(Date.parse(v))
  const a = raw?.alert
  if (!a || !Number.isInteger(a.version) || typeof a.title !== 'string' || !a.title.trim() || typeof a.message !== 'string' || !Array.isArray(a.grades) || !date(a.startsAt) || !(a.endsAt === null || date(a.endsAt))) return null
  return { version: a.version, title: a.title.slice(0, 80), message: a.message.slice(0, 200), grades: cleanGrades(ours(a.grades.map(String))), startsAt: a.startsAt, endsAt: a.endsAt, down: a.down === true }
}

export async function connectAlert(school: School, id: unknown): Promise<Result> {
  if (typeof id !== 'string' || !UUID.test(id)) return { status: 404, body: { error: 'not_found' } }
  if (!school.sharedId) return { status: 409, body: { error: 'off' } }
  const payload = await payloadClient()
  let done: Announcement | null = null
  let used = -1
  // Looks again after saving, in case it was changed or taken down in between.
  for (let i = 0; i < 4; i++) {
    let sent: Sent | null
    try {
      const res = await fetch(`${bannerConnect()}/api/app/alert/${school.sharedId}/${id}`, { headers: { Authorization: `School ${school.appCode}` }, signal: AbortSignal.timeout(6000), cache: 'no-store' })
      if (res.status === 401) return { status: 409, body: { error: 'off' } }
      if (res.status === 404) return { status: 404, body: { error: 'not_found' } }
      sent = res.ok ? read(await res.json()) : null
    } catch (err) {
      console.error('connect-alert:', err instanceof Error ? err.name : 'no answer')
      return later
    }
    if (!sent) return later
    if (sent.version === used) break
    done = await use(payload, school, id, sent)
    used = sent.version
  }
  const showing = done?._status === 'published'
  const phones = showing && alertsOn() && (await devicesFor(payload, school.id, done!.grades ?? [])).length > 0
  return { status: 200, body: { version: used, showing, phones } }
}

const find = async (payload: Payload, school: number, connectId: string) =>
  (await payload.find({ collection: 'announcements', where: { and: [{ connectId: { equals: connectId } }, { school: { equals: school } }] }, limit: 1, depth: 0, draft: false, overrideAccess: true })).docs[0] ?? null

async function use(payload: Payload, school: School, connectId: string, sent: Sent): Promise<Announcement | null> {
  const words = {
    title: sent.title,
    message: sent.message || null,
    grades: sent.grades as Announcement['grades'],
    // Never ahead of our own clock, or it would count as scheduled and phones would stay quiet.
    startsAt: new Date(Math.min(Date.parse(sent.startsAt), Date.now())).toISOString(),
    endsAt: sent.endsAt,
    connectVersion: sent.version,
  }
  for (let tries = 0; ; tries++) {
    const had = await find(payload, school.id, connectId)
    if (had) {
      if ((had.connectVersion ?? 0) >= sent.version) return had
      const data = sent.down ? { connectVersion: sent.version, _status: 'draft' as const } : { ...words, _status: 'published' as const }
      return payload.update({ collection: 'announcements', id: had.id, data, depth: 0, overrideAccess: true })
    }
    if (sent.down) return null
    try {
      return await payload.create({
        collection: 'announcements',
        data: { ...words, connectId, school: school.id, display: 'bar', style: 'urgent', showOn: 'all', dismissible: true, hideFromApp: false, alertPhones: true, _status: 'published' },
        depth: 0,
        overrideAccess: true,
      })
    } catch (err) {
      // connectId is unique: asked twice at once, and the other one made it.
      if (tries || !(await find(payload, school.id, connectId))) throw err
    }
  }
}
