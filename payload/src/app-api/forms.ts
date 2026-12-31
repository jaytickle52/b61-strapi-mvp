import type { Payload } from 'payload'
import { connectKey } from '@/b61/elements/form/connect'
import type { School } from '@/payload-types'

/*
 * Which published pages hold a form, for Banner Connect's list of where forms
 * are (src/lib/form-pages in jaytickle52/banner-connect-app). It opens those
 * pages each night and tells Banner 61 when a form is missing. Only what
 * anyone can see on the website: no answers, no email settings.
 */

/** `connect` is a Banner Connect form's key, or null for one of the website's own. */
type OnPage = { name: string; connect: string | null }

/** Form elements anywhere in a page, however deep: a tab, a slide, a section. */
export function formBlocks(node: unknown, found: any[] = []): any[] {
  if (Array.isArray(node)) for (const n of node) formBlocks(n, found)
  else if (node && typeof node === 'object') {
    if ((node as any).blockType === 'b61Form') found.push(node)
    else for (const v of Object.values(node)) formBlocks(v, found)
  }
  return found
}

export async function pagesWithForms(payload: Payload, school: School): Promise<{ title: string; url: string; forms: OnPage[] }[]> {
  // Until a school has its own address, its pages can't be opened without being told which school.
  const own = school.domains?.[0]?.domain?.replace(/^https?:\/\//, '').replace(/\/+$/, '')
  if (!own) return []
  const forms = await payload.find({ collection: 'forms', where: { school: { equals: school.id } }, pagination: false, depth: 0, select: { title: true }, overrideAccess: true })
  const titles = new Map(forms.docs.map((f) => [String(f.id), f.title]))
  const list = []
  for (let page = 1, more = true; more; page++) {
    const found = await payload.find({
      collection: 'pages',
      where: { and: [{ school: { equals: school.id } }, { _status: { equals: 'published' } }, { isPacket: { not_equals: true } }] },
      sort: 'slug',
      limit: 100,
      page,
      depth: 0,
      select: { title: true, slug: true, sections: true },
      overrideAccess: true,
    })
    for (const p of found.docs) {
      const on = formBlocks(p.sections).flatMap((b): OnPage[] => {
        if (b.source === 'connect') {
          const key = connectKey(b.connectForm)
          return key ? [{ name: 'Banner Connect form', connect: key }] : []
        }
        const name = titles.get(String(b.form))
        return name ? [{ name, connect: null }] : []
      })
      if (on.length) list.push({ title: p.title, url: `https://${own}${p.slug === 'home' ? '/' : `/${p.slug}`}`, forms: on })
    }
    more = found.hasNextPage
  }
  return list
}
