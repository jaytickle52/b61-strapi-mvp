import type { Endpoint } from 'payload'
import { canManagePeopleAt, canPublishAt } from '../access'
import { cleanGrades } from '../school/grades'
import { newCode, showCode } from './code'
import { alertsOn, devicesFor, lastAlert, sendLater, unfinished } from './push'

const no = (status: number, error: string) => Response.json({ error }, { status })

/** School settings > Parents > School app: the code to give families. Editors and School Admins. */
export const appCodeEndpoint: Endpoint = {
  path: '/:id/app-code',
  method: 'get',
  handler: async (req) => {
    const id = Number(req.routeParams?.id)
    if (!id || !canPublishAt(req.user, id)) return no(403, 'Only Editors and School Admins can see the app code.')
    const school = await req.payload.findByID({ collection: 'schools', id, depth: 0, overrideAccess: true, disableErrors: true, req })
    if (!school) return no(404, 'No such school.')
    return Response.json({
      on: Boolean(school.inApp),
      code: school.appCode ? showCode(school.appCode) : null,
      phones: (await devicesFor(req.payload, id)).length,
      canChange: canManagePeopleAt(req.user, id),
    })
  },
}

/** A new code, when the old one got around. Phones already in the app are asked for the new one. School Admins. */
export const newAppCodeEndpoint: Endpoint = {
  path: '/:id/app-code',
  method: 'post',
  handler: async (req) => {
    const id = Number(req.routeParams?.id)
    if (!id || !canManagePeopleAt(req.user, id)) return no(403, 'Only a School Admin can change the app code.')
    const school = await req.payload.update({ collection: 'schools', id, data: { appCode: newCode() }, depth: 0, overrideAccess: true, req })
    return Response.json({ code: showCode(school.appCode!) })
  },
}

/** For the note beside an urgent announcement: who it would reach, and whether it already went out. */
export const alertStatusEndpoint: Endpoint = {
  path: '/alert-status',
  method: 'get',
  handler: async (req) => {
    const q = new URL(req.url!).searchParams
    const school = Number(q.get('school'))
    if (!school || !canPublishAt(req.user, school)) return no(403, 'Not allowed.')
    const doc = await req.payload.findByID({ collection: 'schools', id: school, depth: 0, overrideAccess: true, disableErrors: true, req })
    const id = Number(q.get('id'))
    const last = id ? await lastAlert(req.payload, id, school) : null
    return Response.json({
      on: Boolean(doc?.inApp) && alertsOn(),
      phones: (await devicesFor(req.payload, school, cleanGrades((q.get('grades') ?? '').split(',')))).length,
      last: last && { status: unfinished(last) ? 'failed' : last.status, sentAt: last.createdAt, sent: last.sent ?? 0, phones: last.phones ?? 0, until: last.until ?? null },
    })
  },
}

/** "Try again" after an alert that didn't reach every phone. Only the ones missed get it. */
export const alertRetryEndpoint: Endpoint = {
  path: '/:id/alert-retry',
  method: 'post',
  handler: async (req) => {
    const id = Number(req.routeParams?.id)
    const doc = id ? await req.payload.findByID({ collection: 'announcements', id, depth: 0, overrideAccess: true, disableErrors: true, req }) : null
    if (!doc || !canPublishAt(req.user, doc.school)) return no(403, 'Not allowed.')
    if (alertsOn()) sendLater(req.payload, id)
    return Response.json({ ok: true })
  },
}
