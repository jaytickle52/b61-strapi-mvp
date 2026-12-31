import { createHash, timingSafeEqual } from 'node:crypto'
import type { Endpoint, PayloadRequest } from 'payload'
import { siteOrigin } from '../email/school'
import { saveShared } from '../review/state'
import { addPerson, inviteExpired, renewInvite } from '../users/invite'
import { makePreviewToken } from './preview-token'
import { BUILDABLE_STAGES } from './stages'

/*
 * Base Camp's Share drafts button, in one call:
 *
 *   POST /api/base-camp/share-drafts   x-base-camp-key: <PAYLOAD_BASE_CAMP_KEY>
 *   { school, names, email, name?, editBy?, portalUrl? }
 *   -> { url, expires, invite: 'sent' | 'already' | 'failed', message? }
 *
 * Moves the school to Review, invites its editor as School Admin and makes a
 * fresh preview link. editBy (ms) and portalUrl (its Your site page) show on
 * the school's review screen (src/review). Pressing it again only makes a new link, unless the
 * invite ran out unused, in which case they get a new one.
 *
 * Off until PAYLOAD_BASE_CAMP_KEY (32 characters or more) is set here and, with
 * the same value, in Base Camp's Convex settings. The key can do this and nothing else:
 * only schools in Setup or Review, never a live one, and `names` must hold the
 * school's name, so a mix-up can't give one school's people another's site.
 */

const same = (a: string, b: string) =>
  timingSafeEqual(createHash('sha256').update(a).digest(), createHash('sha256').update(b).digest())

const plain = (v: unknown) =>
  String(v ?? '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’.]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/^the /, '')

const no = (message: string, status: number) => Response.json({ message }, { status, headers: { 'cache-control': 'no-store' } })

export const shareDraftsEndpoint: Endpoint = {
  path: '/base-camp/share-drafts',
  method: 'post',
  handler: async (req: PayloadRequest) => {
    const key = (process.env.PAYLOAD_BASE_CAMP_KEY ?? '').trim()
    if (key.length < 32) return no('Base Camp isn’t connected to the school sites yet.', 503)
    if (!same(req.headers.get('x-base-camp-key') ?? '', key)) return no('That key isn’t right.', 401)

    const body: any = (await req.json?.().catch(() => null)) ?? {}
    const id = Number(body.school)
    const email = String(body.email ?? '').trim().toLowerCase()
    const name = typeof body.name === 'string' ? body.name.trim().slice(0, 120) : ''
    const names: string[] = Array.isArray(body.names) ? body.names.map(plain).filter(Boolean) : []
    if (!Number.isSafeInteger(id) || id < 1) return no('Give the school id.', 400)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return no('Give the editor’s full email address.', 400)

    const school: any = await req.payload.findByID({ collection: 'schools', id, depth: 0, overrideAccess: true }).catch(() => null)
    if (!school) return no('No school in Payload has that id.', 409)
    if (!names.includes(plain(school.name)))
      return no(`That preview link is for ${school.name}. Use the link for this school, or give it the same name in Payload and Base Camp.`, 409)
    if (school.setupStage === 'live') return no(`${school.name} is already Live, so there are no drafts to share.`, 409)
    if (!BUILDABLE_STAGES.includes(school.setupStage))
      return no(`${school.name} isn’t in Setup or Review. Set its Schoolbox setup stage in Banner 61 > Schools first.`, 409)

    // Nobody is signed in on this request, whatever cookies came with it: the
    // key is what allowed it, and the invite should say Banner 61.
    ;(req as any).user = null
    const added = await addPerson(req, { email, name, school: id, role: 'schoolAdmin' })
    let invite: 'sent' | 'already' | 'failed' =
      added.outcome === 'sent' ? 'sent' : added.outcome === 'here' || added.outcome === 'admin' ? 'already' : 'failed'
    let message = invite === 'failed' ? added.message : undefined
    if (added.outcome === 'here' && inviteExpired(added.person)) {
      try {
        invite = (await renewInvite(req, added.person, id)) ? 'sent' : 'failed'
        if (invite === 'failed') message = 'Email isn’t switched on in Payload, so nothing was sent.'
      } catch (e: any) {
        invite = 'failed'
        message = e?.message ?? 'The invite email didn’t go.'
      }
    }
    // The email never went, so the next press should try it again.
    if (invite === 'failed')
      await req.payload.db
        .updateMany({ collection: 'users', where: { and: [{ email: { equals: email } }, { lastSignInAt: { exists: false } }] }, data: { invitedAt: null } })
        .catch(() => undefined)

    if (school.setupStage !== 'review')
      await req.payload.update({ collection: 'schools', id, data: { setupStage: 'review' } as any, depth: 0, overrideAccess: true })
    // The review screen works without these, so they never stop a share.
    await saveShared(req.payload, id, body).catch((e) => req.payload.logger.error(`[b61] Review details for ${school.slug}: ${e?.message ?? e}`))
    const { token, expires } = makePreviewToken(id)
    const origin = siteOrigin() || new URL(req.url ?? 'http://localhost:3000').origin
    req.payload.logger.info(`[b61] Base Camp shared ${school.slug}'s drafts (invite: ${invite})`)
    return Response.json(
      { url: `${origin}/next/setup-preview?t=${encodeURIComponent(token)}`, expires: expires.toISOString(), invite, ...(message ? { message } : {}) },
      { headers: { 'cache-control': 'no-store' } },
    )
  },
}
