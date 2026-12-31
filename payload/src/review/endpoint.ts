import type { Endpoint } from 'payload'
import { idOf } from '../access'
import { reviewing, setChecked } from './state'

/*
 *   POST /api/schools/review/check  { page, checked }
 *
 * "This page looks good", from the school's own people while in Review. School
 * accounts can't write to schools, so this is the only thing they can change there.
 */
export const reviewCheckEndpoint: Endpoint = {
  path: '/review/check',
  method: 'post',
  handler: async (req) => {
    const no = (message: string, status: number) => Response.json({ message }, { status })
    if (!req.user) return no('Sign in first.', 401)
    const body: any = (await req.json?.().catch(() => null)) ?? {}
    const id = Number(body.page)
    if (!Number.isSafeInteger(id) || id < 1 || typeof body.checked !== 'boolean') return no('Say which page, and whether it is checked.', 400)
    const page: any = await req.payload.findByID({ collection: 'pages', id, depth: 0, draft: true, overrideAccess: true, disableErrors: true, select: { school: true } as any })
    const schoolId = idOf(page?.school)
    const school = schoolId == null ? null : await req.payload.findByID({ collection: 'schools', id: schoolId, depth: 0, overrideAccess: true, disableErrors: true })
    // The same answer for another school's page as for one that doesn't exist.
    if (!school || !reviewing(req.user, school)) return no('That page isn’t waiting for your review.', 403)
    await setChecked(req.payload, school.id, id, req.user.id, body.checked)
    return Response.json({ ok: true, checked: body.checked })
  },
}
