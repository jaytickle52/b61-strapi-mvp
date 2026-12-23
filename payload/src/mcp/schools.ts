import type { PayloadRequest } from 'payload'
import { z } from 'zod/v3'
import { isB61Admin } from '../access'
import { originOf } from './origin'

/*
 * createSchool: adds a new site (a "school") so Claude can start a build
 * without someone adding it in the admin first. Banner 61 admins' keys only.
 *
 * It does exactly what "Create new" under Banner 61 > Schools does: the school
 * gets its School settings, the standard forms (inquiry, visit, contact, apply)
 * and their pages (src/school/starter.ts). It doesn't set domains or the
 * Schoolbox setup stage: pointing a domain is a launch step, done in the admin.
 *
 * The school is created outside the MCP request on purpose. Everything else
 * Claude writes over MCP is forced to a draft (draftsOnlyOverMcp), and that
 * would leave the new school's settings and standard pages unpublished.
 * Publishing those is safe: a school without a domain is only reachable on the
 * shared demo address, which search engines are always told to skip.
 */

type Out = { content: { type: 'text'; text: string }[] }
const text = (t: string): Out => ({ content: [{ type: 'text', text: t }] })

/** "St. Mark's Lutheran School" -> "st-marks-lutheran-school". */
export const slugify = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
    .replace(/-+$/g, '')

export const createSchool = {
  name: 'createSchool',
  description:
    'Add a new site (school) to the platform, with its School settings, the standard forms (inquiry, visit, contact, apply) and their pages, ready to build. Give `name`; `slug` (lowercase letters, numbers and dashes, used in links) is made from the name if left out. Check findSchools first so you don’t add a site twice. Domains are added in the admin at launch. Banner 61 admins only.',
  parameters: {
    name: z.string(),
    slug: z.string().optional(),
  } as any,
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<Out> => {
    try {
      if (!isB61Admin(req.user)) return text('Only Banner 61 admins can add a site.')
      const name = String(args.name ?? '').trim().replace(/\s+/g, ' ')
      if (!name) return text('Give the school’s name.')
      if (name.length > 120) return text('That name is too long (120 characters at most).')
      const slug = args.slug ? String(args.slug).trim() : slugify(name)
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return text(`"${slug}" won’t work as a slug: use lowercase letters, numbers and single dashes.`)

      // The slug must be free. A school with the same name only blocks when no slug was given
      // (school names repeat, e.g. two "Trinity Christian School"s, so a different slug is allowed).
      const bySlug: any = (await req.payload.find({ collection: 'schools', where: { slug: { equals: slug } }, depth: 0, limit: 1, overrideAccess: true })).docs[0]
      if (bySlug) return text(`The slug "${slug}" is taken by ${bySlug.name} (id ${bySlug.id}). If that's the same school, use it; otherwise give a different \`slug\`.`)
      if (!args.slug) {
        const byName: any = (await req.payload.find({ collection: 'schools', where: { name: { equals: name } }, depth: 0, limit: 1, overrideAccess: true })).docs[0]
        if (byName) return text(`There is already a site called ${byName.name} (slug ${byName.slug}, id ${byName.id}). If it's the same school, use it; if it's a different school with the same name, call createSchool again with its own \`slug\`.`)
      }

      // No `req`: see the note at the top (the starter must publish, not draft).
      const school: any = await req.payload.create({ collection: 'schools', data: { name, slug } as any, depth: 0, overrideAccess: true })

      const mine = { school: { equals: school.id } }
      const [settings, forms, pages] = await Promise.all([
        req.payload.find({ collection: 'school-settings', where: mine, depth: 0, limit: 1, overrideAccess: true }),
        req.payload.count({ collection: 'forms' as any, where: mine, overrideAccess: true }),
        req.payload.find({ collection: 'pages', where: mine, depth: 0, limit: 20, overrideAccess: true, select: { slug: true } as any }),
      ])
      const settingsId = (settings.docs[0] as any)?.id
      const origin = originOf(req)
      const lines = [
        `Site added: ${school.name}, id ${school.id}, slug ${school.slug}.`,
        settingsId
          ? `School settings: id ${settingsId} (${origin}/admin/collections/school-settings/${settingsId})`
          : 'School settings were not made; open the school in Banner 61 > Schools and save it once to retry.',
        `Standard forms: ${forms.totalDocs}. Pages: ${pages.docs.map((p: any) => p.slug).join(', ') || 'none'}.`,
        `View it at ${origin}/next/school/${school.slug} (no domain yet; add one in Banner 61 > Schools at launch).`,
      ]
      return text(lines.join('\n'))
    } catch (e: any) {
      const details = e?.data?.errors?.map((x: any) => `${x.path ?? x.field}: ${x.message}`).join('\n')
      return text(`Couldn't add the site: ${e?.message ?? e}${details ? `\n${details}` : ''}`)
    }
  },
}
