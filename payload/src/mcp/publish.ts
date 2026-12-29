import { createHash } from 'node:crypto'
import type { PayloadRequest } from 'payload'
import { z } from 'zod/v3'
import { isB61Admin } from '../access'
import { originOf } from './origin'

/*
 * publish: makes drafts live, the same as pressing Publish in the editor.
 * Banner 61 admins' keys only, and its switch starts OFF on every key (and
 * "Turn all on" leaves it alone): an admin turns it on for the keys that
 * should be able to publish.
 *
 * Two ways to call it:
 * - `collection` + `ids`: publish those items' latest drafts.
 * - `school`: list everything at that school with unpublished changes (the
 *   launch "publish all") and get a `confirm` code. Calling again with that
 *   code publishes exactly the items listed, and only if none has changed
 *   since. Items whose text still holds [bracketed] notes are held back
 *   unless `includeBracketed: true`.
 *
 * How it saves: `{ _status: 'published' }` alone, as the editor's Publish
 * does. Payload fills every other field from the latest draft at the moment
 * of the save, so what goes live is exactly that draft.
 *
 * Everything else written over MCP stays a draft (draftsOnlyOverMcp in
 * config.ts). This tool saves outside the MCP request so that rule doesn't
 * turn the publish back into a draft, but it still acts as the key's owner:
 * Payload's normal access rules and hooks apply (overrideAccess: false), and
 * an item someone has open in the editor is left alone (overrideLock: false).
 * Nothing is deleted.
 */

type Out = { content: { type: 'text'; text: string }[] }
const text = (t: string): Out => ({ content: [{ type: 'text', text: t }] })

/** Collections that have drafts. Must match MCP_DRAFT_COLLECTIONS in config.ts (checked there). */
export const PUBLISHABLE = ['pages', 'news', 'events', 'staff', 'announcements', 'school-settings'] as const
export type Publishable = (typeof PUBLISHABLE)[number]
export type Item = { collection: Publishable; doc: any; isNew: boolean }

const PAGE_SIZE = 200

/** Fields that hold code or addresses, never words a school would leave a note in. */
const NOT_TEXT = new Set(['customCss', 'cssClass', 'anchor', 'url', 'href', 'video', 'embed', 'slug', 'filename'])

/** "[Add tuition amounts]" or "[ 2027 dates ]", but not a markdown link "[text](url)". */
const BRACKET = /\[\s*[A-Za-z0-9][^[\]]{2,}\](?!\()/

/**
 * A [bracketed note] left in for the school. Checks words only: plain text
 * fields, and Lexical paragraphs with their text pieces joined (so
 * "[Add **tuition**]" still counts). Code and address fields are skipped.
 */
export function hasBracketNote(value: unknown, key = ''): boolean {
  if (NOT_TEXT.has(key)) return false
  if (typeof value === 'string') return BRACKET.test(value)
  if (Array.isArray(value)) return value.some((v) => hasBracketNote(v))
  if (value && typeof value === 'object') {
    const node = value as Record<string, any>
    if (Array.isArray(node.children) && node.children.some((c: any) => c && typeof c.text === 'string')) {
      const joined = node.children.map((c: any) => (typeof c?.text === 'string' ? c.text : '')).join('')
      if (BRACKET.test(joined)) return true
    }
    return Object.entries(node).some(([k, v]) => k !== 'text' && hasBracketNote(v, k))
  }
  return false
}

export const labelOf = (collection: Publishable, doc: any): string =>
  collection === 'school-settings' ? 'School settings' : String(doc.title ?? doc.name ?? doc.slug ?? `#${doc.id}`)

export const noun: Record<Publishable, string> = {
  pages: 'Page',
  news: 'News',
  events: 'Event',
  staff: 'Staff',
  announcements: 'Announcement',
  'school-settings': 'Settings',
}

const errText = (e: any): string => {
  const details = e?.data?.errors?.map((x: any) => `${x.path ?? x.field}: ${x.message}`).join('; ')
  const msg = String(e?.message ?? e)
  if (/lock/i.test(msg)) return 'someone has it open in the editor; try again once they close it'
  return `${msg}${details ? ` (${details})` : ''}`
}

/** The latest version of an item (its draft if it has one), as the key's owner may see it. */
async function latest(req: PayloadRequest, collection: Publishable, id: number | string): Promise<{ doc?: any; error?: string }> {
  try {
    const doc = await (req.payload.findByID as any)({ collection, id, draft: true, depth: 0, overrideAccess: false, user: req.user })
    return { doc }
  } catch (e: any) {
    return { error: e?.status === 404 || /not found/i.test(String(e?.message)) ? 'not found' : errText(e) }
  }
}

/** Whether the item has ever been live (false: publishing makes it appear for the first time). */
async function wasLive(req: PayloadRequest, collection: Publishable, id: number | string): Promise<boolean> {
  const main: any = await (req.payload.findByID as any)({ collection, id, draft: false, depth: 0, overrideAccess: false, user: req.user }).catch(() => null)
  return main?._status === 'published'
}

/** Publishes the latest draft. Returns an error message, or null. */
export async function publishOne(req: PayloadRequest, collection: Publishable, id: number | string): Promise<string | null> {
  try {
    // No `req` on purpose: see the note at the top.
    await (req.payload.update as any)({
      collection,
      id,
      data: { _status: 'published' },
      draft: false,
      depth: 0,
      overrideAccess: false,
      overrideLock: false,
      user: req.user,
    })
    return null
  } catch (e) {
    return errText(e)
  }
}

/** Everything at a school with unpublished changes, every page of results. */
export async function pendingAt(req: PayloadRequest, schoolId: number): Promise<Item[]> {
  const out: Item[] = []
  for (const collection of PUBLISHABLE) {
    for (let page = 1; ; page++) {
      const res: any = await (req.payload.find as any)({
        collection,
        where: { and: [{ school: { equals: schoolId } }, { _status: { equals: 'draft' } }] },
        draft: true,
        depth: 0,
        limit: PAGE_SIZE,
        page,
        overrideAccess: false,
        user: req.user,
      })
      for (const doc of res.docs ?? []) {
        // Urgent alerts belong to Banner Connect: a draft here is one that was taken down.
        if (collection === 'announcements' && doc.connectId) continue
        if (doc._status === 'draft') out.push({ collection, doc, isNew: !(await wasLive(req, collection, doc.id)) })
      }
      if (!res.hasNextPage) break
    }
  }
  return out
}

/** A short code naming exactly these items as they are now. */
export const codeFor = (items: Item[]) =>
  createHash('sha256')
    .update(items.map((p) => `${p.collection}:${p.doc.id}:${p.doc.updatedAt}`).sort().join('\n'))
    .digest('hex')
    .slice(0, 12)

export const publish = {
  name: 'publish',
  description:
    "Publish drafts so they go live, the same as Publish in the editor. Either give `collection` and `ids` (publishes those items' latest drafts), or give `school` (id) to list everything at that school with unpublished changes plus a confirm code; call again with `school` and `confirm` set to that code to publish exactly what was listed. Items with [bracketed] notes left in are held back unless `includeBracketed: true`. Only publish what the person has asked to go live. Banner 61 admins only.",
  parameters: {
    collection: z.enum(PUBLISHABLE).optional(),
    ids: z.array(z.union([z.string(), z.number()])).optional(),
    school: z.union([z.string(), z.number()]).optional(),
    confirm: z.string().optional(),
    includeBracketed: z.boolean().optional(),
  } as any,
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<Out> => {
    if (!isB61Admin(req.user)) return text('Only Banner 61 admins can publish through Claude.')
    const origin = originOf(req)
    const link = (c: Publishable, id: number | string) => `${origin}/admin/collections/${c}/${id}`

    // A school's whole set of drafts.
    if (args.school !== undefined && args.school !== null && args.school !== '') {
      if (args.ids) return text('Give either `school` or `collection` + `ids`, not both.')
      const id = String(args.school)
      if (!/^\d+$/.test(id)) return text('Give the school id.')
      const school: any = await req.payload.findByID({ collection: 'schools', id: Number(id), depth: 0, overrideAccess: true }).catch(() => null)
      if (!school) return text('No school with that id.')
      const pending = await pendingAt(req, school.id)
      if (!pending.length) return text(`${school.name} has no unpublished changes.`)
      const bracketed = pending.filter((p) => hasBracketNote(p.doc))
      const ready = args.includeBracketed ? pending : pending.filter((p) => !hasBracketNote(p.doc))
      const code = codeFor(ready)
      const line = (p: Item) =>
        `- ${noun[p.collection]}: ${labelOf(p.collection, p.doc)} (${p.isNew ? 'new, never live' : 'changes to a live item'}) ${link(p.collection, p.doc.id)}${hasBracketNote(p.doc) ? ' [has bracketed notes]' : ''}`

      if (!args.confirm) {
        const lines = [`${school.name}: ${pending.length} item(s) with unpublished changes. Nothing has been published.`, ...pending.map(line)]
        if (bracketed.length && !args.includeBracketed)
          lines.push(`${bracketed.length} item(s) still have [bracketed] notes and will be held back; pass includeBracketed: true to include them.`)
        if (ready.length) lines.push(`To publish the ${ready.length} item(s) that would go, call publish again with school ${school.id} and confirm "${code}".`)
        return text(lines.join('\n'))
      }
      if (args.confirm !== code)
        return text(
          'Nothing published: the confirm code doesn’t match. Something at this school changed since it was listed, or the code is wrong. Call publish with just `school` to list it again.',
        )

      const done: string[] = []
      const failed: string[] = []
      for (const p of ready) {
        const err = await publishOne(req, p.collection, p.doc.id)
        if (err) failed.push(`- ${noun[p.collection]}: ${labelOf(p.collection, p.doc)}: ${err}`)
        else done.push(`- ${noun[p.collection]}: ${labelOf(p.collection, p.doc)}`)
      }
      const held = args.includeBracketed ? [] : bracketed
      return text(
        [
          `${school.name}: published ${done.length} item(s).`,
          ...done,
          ...(held.length ? [`Held back (still have [bracketed] notes):`, ...held.map(line)] : []),
          ...(failed.length ? [`Couldn't publish:`, ...failed] : []),
        ].join('\n'),
      )
    }

    // Named items.
    const collection = args.collection as Publishable | undefined
    const ids = (args.ids as (string | number)[] | undefined) ?? []
    if (!collection || !PUBLISHABLE.includes(collection)) return text(`Give \`collection\` (one of ${PUBLISHABLE.join(', ')}) and \`ids\`, or \`school\`.`)
    if (!ids.length) return text('Give the `ids` to publish.')
    if (ids.length > 50) return text('Publish at most 50 items at a time.')

    const lines: string[] = []
    let count = 0
    for (const id of ids) {
      const { doc, error } = await latest(req, collection, id)
      if (!doc) {
        lines.push(`- #${id}: ${error}`)
        continue
      }
      const name = labelOf(collection, doc)
      if (doc._status !== 'draft') {
        lines.push(`- ${name}: already live, no unpublished changes`)
        continue
      }
      const err = await publishOne(req, collection, id)
      if (err) lines.push(`- ${name}: couldn't publish: ${err}`)
      else {
        count++
        lines.push(`- ${name}: published${hasBracketNote(doc) ? ' (note: it still has [bracketed] notes)' : ''}`)
      }
    }
    return text([`Published ${count} of ${ids.length}.`, ...lines].join('\n'))
  },
}
