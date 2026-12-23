import type { Endpoint, Field, PayloadRequest } from 'payload'
import { isB61Admin } from '../access'
import { twoFactorPending } from '../users/two-factor-rules'
import { codeFor, hasBracketNote, type Item, labelOf, noun, pendingAt, publishOne } from '../mcp/publish'

/*
 * "Publish all" for launch day: every draft at a school goes live in one
 * step, from the school's page in the admin (Banner 61 only).
 *
 *   GET  /api/schools/:id/unpublished   what has unpublished changes, plus a code
 *   POST /api/schools/:id/publish-all   { confirm, includeBracketed? }
 *
 * Same rules as Claude's publish tool (src/mcp/publish.ts): the code names
 * exactly the items listed, so nothing that changed after the list was shown
 * goes live; items with [bracketed] notes left in are held back unless
 * includeBracketed; each save is the editor's own Publish, with access rules
 * and editing locks respected.
 */

const deny = (req: PayloadRequest) =>
  !req.user
    ? Response.json({ message: 'Sign in first.' }, { status: 401 })
    : !isB61Admin(req.user) || twoFactorPending(req.user)
      ? Response.json({ message: 'Banner 61 only.' }, { status: 403 })
      : null

async function schoolFor(req: PayloadRequest): Promise<any | Response> {
  const id = String(req.routeParams?.id ?? '')
  if (!/^\d+$/.test(id)) return Response.json({ message: 'Unknown school.' }, { status: 404 })
  const school = await req.payload.findByID({ collection: 'schools', id: Number(id), depth: 0, overrideAccess: true }).catch(() => null)
  return school ?? Response.json({ message: 'Unknown school.' }, { status: 404 })
}

const row = (p: Item) => ({
  collection: p.collection,
  kind: noun[p.collection],
  id: p.doc.id,
  label: labelOf(p.collection, p.doc),
  isNew: p.isNew,
  bracketed: hasBracketNote(p.doc),
})

function summary(pending: Item[], includeBracketed: boolean) {
  const ready = includeBracketed ? pending : pending.filter((p) => !hasBracketNote(p.doc))
  return { ready, code: codeFor(ready) }
}

export const unpublishedEndpoint: Endpoint = {
  path: '/:id/unpublished',
  method: 'get',
  handler: async (req) => {
    const no = deny(req)
    if (no) return no
    const school = await schoolFor(req)
    if (school instanceof Response) return school
    const pending = await pendingAt(req, school.id)
    const withNotes = req.searchParams?.get('includeBracketed') === '1'
    const { ready, code } = summary(pending, withNotes)
    return Response.json({ items: pending.map(row), ready: ready.length, code })
  },
}

export const publishAllEndpoint: Endpoint = {
  path: '/:id/publish-all',
  method: 'post',
  handler: async (req) => {
    const no = deny(req)
    if (no) return no
    const school = await schoolFor(req)
    if (school instanceof Response) return school
    const body: any = (await req.json?.().catch(() => null)) ?? {}
    const withNotes = body.includeBracketed === true
    const pending = await pendingAt(req, school.id)
    const { ready, code } = summary(pending, withNotes)
    if (!ready.length) return Response.json({ message: 'Nothing to publish.' }, { status: 409 })
    if (typeof body.confirm !== 'string' || body.confirm !== code)
      return Response.json(
        { message: 'Something at this school changed since the list was shown. Nothing was published: check the list again.' },
        { status: 409 },
      )
    const published: ReturnType<typeof row>[] = []
    const failed: (ReturnType<typeof row> & { error: string })[] = []
    for (const p of ready) {
      const error = await publishOne(req, p.collection, p.doc.id)
      if (error) failed.push({ ...row(p), error })
      else published.push(row(p))
    }
    const heldBack = withNotes ? [] : pending.filter((p) => hasBracketNote(p.doc)).map(row)
    return Response.json({ published, failed, heldBack })
  },
}

/** Sidebar panel on a school's page. */
export const publishAllField: Field = {
  name: 'publishAll',
  type: 'ui',
  admin: {
    position: 'sidebar',
    condition: (_data, _sibling, { user }: any) => isB61Admin(user),
    components: { Field: '@/publish/PublishAllPanel#PublishAllPanel' },
  },
}
