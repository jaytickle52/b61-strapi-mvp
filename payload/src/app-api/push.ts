import { after } from 'next/server'
import type { CollectionAfterChangeHook, Payload } from 'payload'
import type { Announcement, AppAlert, AppDevice } from '../payload-types'
import { noticeState } from '../announcements/status'
import { cleanGrades, forGrades } from '../school/grades'

/*
 * Urgent announcements on parents' phones, through Expo's push service.
 *
 * Publishing an Urgent bar that is showing now, with "Also alert phones" on,
 * sends one alert to every phone following the school (or only its grades).
 * Editing it afterwards doesn't send again. Using it again after it ended or
 * was taken down does. One set to start later sends nothing: the job queue
 * runs once a day, and a closing that arrives the next morning is worse than none.
 *
 * Each send is a row in app-alerts. Its `pending` list shrinks as phones are
 * reached, so a send that failed or was cut off carries on where it stopped
 * ("Try again" beside the announcement, or publishing it again).
 *
 * Sends only from the live site. Preview copies hold real phones' addresses.
 */

const EXPO = 'https://exp.host/--/api/v2/push'
/** APP_PUSH_URL is for tests: a pretend Expo. Never set it on Vercel. */
const pushUrl = () => (process.env.VERCEL ? EXPO : process.env.APP_PUSH_URL || EXPO)
export const alertsOn = () => (process.env.VERCEL ? process.env.VERCEL_ENV === 'production' : Boolean(process.env.APP_PUSH_URL))

const idOf = (v: unknown) => (v && typeof v === 'object' ? (v as { id: number }).id : (v as number))

/** An announcement that belongs on phones right now. */
export const isAlert = (a: Partial<Announcement>, now = Date.now()) =>
  a.style === 'urgent' &&
  (a.display ?? 'bar') === 'bar' &&
  a.showOn !== 'pages' &&
  a.alertPhones === true &&
  !a.hideFromApp &&
  noticeState({ published: a._status === 'published', startsAt: a.startsAt, endsAt: a.endsAt }, now) === 'showing'

export async function devicesFor(payload: Payload, school: number, grades: string[] = []): Promise<AppDevice[]> {
  const { docs } = await payload.find({ collection: 'app-devices', where: { school: { equals: school } }, pagination: false, depth: 0, overrideAccess: true })
  return docs.filter((d) => forGrades(grades, cleanGrades(d.grades)))
}

export async function lastAlert(payload: Payload, announcement: number, school: number): Promise<AppAlert | null> {
  const { docs } = await payload.find({
    collection: 'app-alerts',
    where: { and: [{ announcementId: { equals: announcement } }, { school: { equals: school } }] },
    sort: '-run',
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  return docs[0] ?? null
}

/** An alert from Banner Connect goes to phones once, ever: however often it's changed, taken down or put back. */
export async function lastConnectAlert(payload: Payload, connectId: string, school: number): Promise<AppAlert | null> {
  const { docs } = await payload.find({ collection: 'app-alerts', where: { and: [{ key: { contains: `:${connectId}:` } }, { school: { equals: school } }] }, sort: '-run', limit: 1, depth: 0, overrideAccess: true })
  return docs[0] ?? null
}

/** Runs once the save has been answered (and committed), so a slow push never holds up publishing. */
export const alertPhones: CollectionAfterChangeHook<Announcement> = ({ doc, previousDoc, req }) => {
  if (!alertsOn() || (doc.style !== 'urgent' && previousDoc?.style !== 'urgent')) return doc
  sendLater(req.payload, doc.id)
  return doc
}

export function sendLater(payload: Payload, id: number) {
  const send = () => sendAlert(payload, id).catch((err) => payload.logger.error({ err, msg: `App alert for announcement ${id} failed` }))
  try {
    after(send)
  } catch {
    setTimeout(send, 1000) // not inside a web request (a script)
  }
}

const open = (a: AppAlert, now = Date.now()) => !a.until || new Date(a.until).getTime() > now
/** Longer than any send can take: whatever was sending has died. */
const STUCK = 6 * 60_000
export const unfinished = (a: AppAlert) => a.status === 'failed' || (a.status === 'sending' && Date.now() - new Date(a.updatedAt).getTime() > STUCK)

const BATCH = 100 // Expo's most per request
const AT_ONCE = 6
/** Stop starting new batches in time to record what is left before Vercel ends the function (300 s). */
const BUDGET = 180_000

export async function sendAlert(payload: Payload, id: number) {
  // What is live now, not what was just saved: an autosave on a published item is only a draft.
  const a = await payload.findByID({ collection: 'announcements', id, depth: 0, draft: false, overrideAccess: true, disableErrors: true })
  if (!a) return
  const schoolId = idOf(a.school)
  const last = a.connectId ? await lastConnectAlert(payload, a.connectId, schoolId) : await lastAlert(payload, id, schoolId)
  const current = last && (a.connectId || open(last)) ? last : null

  if (!isAlert(a)) {
    // Taken down, ended early or no longer urgent: that alert is over, so using it again counts as new.
    if (current) await payload.update({ collection: 'app-alerts', id: current.id, data: { until: new Date().toISOString() }, overrideAccess: true })
    return
  }
  const school = await payload.findByID({ collection: 'schools', id: schoolId, depth: 0, overrideAccess: true, disableErrors: true })
  if (!school?.inApp) return
  if (current && !unfinished(current)) {
    // Still the same alert: only its end may have moved.
    if ((current.until ?? null) !== (a.endsAt ?? null)) await payload.update({ collection: 'app-alerts', id: current.id, data: { until: a.endsAt ?? null }, overrideAccess: true })
    return
  }

  let devices = await devicesFor(payload, schoolId, cleanGrades(a.grades))
  if (current) {
    const left = new Set((current.pending as number[] | null) ?? [])
    devices = devices.filter((d) => left.has(d.id))
  }
  const before = current?.sent ?? 0
  const run = (last?.run ?? 0) + 1
  const key = `${schoolId}:${a.connectId ?? id}:${run}`
  let alert: AppAlert
  try {
    // `key` is unique: of two saves at the same moment, one gets to send.
    alert = await payload.create({
      collection: 'app-alerts',
      data: { key, run, announcementId: id, title: a.title, until: a.endsAt ?? null, status: 'sending', phones: before + devices.length, sent: before, pending: devices.map((d) => d.id), school: schoolId },
      overrideAccess: true,
    })
  } catch (err) {
    if ((await payload.count({ collection: 'app-alerts', where: { key: { equals: key } }, overrideAccess: true })).totalDocs) return
    throw err
  }

  const settings = await payload.find({ collection: 'school-settings', where: { school: { equals: schoolId } }, limit: 1, depth: 0, overrideAccess: true })
  // The phone shows the app's name and icon, so the words have to say which school.
  const title = `${settings.docs[0]?.schoolName || school.name}: ${a.title}`
  const message = (d: AppDevice) => ({ to: d.token, title, body: a.message ?? '', sound: 'default', priority: 'high', channelId: 'alerts', data: { open: '/home' } })
  const pending = new Set(devices.map((d) => d.id))
  const tickets: Record<string, number> = {}
  const gone: number[] = []
  let sent = before
  const record = (status: AppAlert['status']) =>
    payload.update({ collection: 'app-alerts', id: alert.id, data: { status, sent, pending: [...pending], tickets: Object.keys(tickets).length ? tickets : null }, overrideAccess: true })

  const sendBatch = async (batch: AppDevice[]): Promise<void> => {
    const res = await expo('/send', batch.map(message))
    if (res.refused && batch.length > 1) {
      // One phone's address can spoil the whole request (it belongs to some other app, say): halve until it's alone.
      const half = Math.ceil(batch.length / 2)
      await sendBatch(batch.slice(0, half))
      return sendBatch(batch.slice(half))
    }
    if (!res.data && !res.refused) return // no answer: still pending
    batch.forEach((d, k) => {
      pending.delete(d.id)
      const t = res.data?.[k]
      if (t?.status === 'ok') {
        sent++
        if (t.id) tickets[t.id] = d.id
      } else if (t?.details?.error === 'DeviceNotRegistered') gone.push(d.id)
    })
  }

  const started = Date.now()
  try {
    for (let i = 0; i < devices.length && Date.now() - started < BUDGET; i += BATCH * AT_ONCE) {
      const round = devices.slice(i, i + BATCH * AT_ONCE)
      await Promise.all(Array.from({ length: Math.ceil(round.length / BATCH) }, (_, k) => sendBatch(round.slice(k * BATCH, (k + 1) * BATCH))))
      if (i + BATCH * AT_ONCE < devices.length) await record('sending')
    }
  } finally {
    await record(pending.size ? 'failed' : 'sent')
  }
  await removeDevices(payload, gone)
}

const removeDevices = async (payload: Payload, ids: number[]) => {
  if (ids.length) await payload.delete({ collection: 'app-devices', where: { id: { in: ids } }, overrideAccess: true })
}

/**
 * One call to Expo. No `data` when it never answered; `refused` when it said
 * the request itself is wrong. Tried again when it is busy, down or slow: after
 * a time-out some phones may get the alert twice, which beats not at all.
 */
async function expo(path: string, body: unknown): Promise<{ data?: any; refused?: boolean }> {
  for (let tries = 0; tries < 3; tries++) {
    if (tries) await new Promise((r) => setTimeout(r, 1000 * 2 ** tries))
    try {
      const res = await fetch(pushUrl() + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json', ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}) },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15_000),
      })
      if (res.ok) return { data: (await res.json()).data }
      if (res.status === 400) return { refused: true }
      if (res.status < 500 && res.status !== 429) return {}
    } catch {
      // timed out or no connection: try again
    }
  }
  return {}
}

/** Daily: Expo reports phones that deleted the app a while after sending. Stop writing to them. */
export async function checkReceipts(payload: Payload): Promise<string> {
  if (!alertsOn()) return 'Off'
  // Receipts take about 15 minutes to appear, and are kept for a day.
  const settled = new Date(Date.now() - 30 * 60_000).toISOString()
  const { docs } = await payload.find({ collection: 'app-alerts', where: { and: [{ tickets: { exists: true } }, { updatedAt: { less_than: settled } }] }, limit: 50, depth: 0, overrideAccess: true })
  let removed = 0
  for (const alert of docs) {
    const tickets = (alert.tickets ?? {}) as Record<string, number>
    const ids = Object.keys(tickets)
    const gone: number[] = []
    let answered = true
    for (let i = 0; i < ids.length; i += 1000) {
      const { data } = await expo('/getReceipts', { ids: ids.slice(i, i + 1000) })
      if (!data) answered = false
      for (const [id, r] of Object.entries<any>(data ?? {})) if (r?.details?.error === 'DeviceNotRegistered') gone.push(tickets[id])
    }
    await removeDevices(payload, gone)
    const old = Date.now() - new Date(alert.createdAt).getTime() > 2 * 86_400_000
    if (answered || old) await payload.update({ collection: 'app-alerts', id: alert.id, data: { tickets: null }, overrideAccess: true })
    removed += gone.length
  }
  return `${docs.length} alerts checked, ${removed} phones removed`
}
