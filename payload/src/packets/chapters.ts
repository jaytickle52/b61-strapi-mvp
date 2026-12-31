import { headingText } from '@/b61/kit/heading'
import { normalizeAnchor } from '@/b61/kit/render/anchor'

/*
 * A packet's chapters come from its own sections, so there is no second list
 * to keep up: a section with an eyebrow starts a chapter, and sections without
 * one belong to the chapter above. A packet with no eyebrows uses its headings.
 */
export type Chapter = { id: string; name: string; about: string | null }
type Section = { blockType?: string; eyebrow?: string | null; heading?: unknown; anchor?: string | null; [k: string]: any }

export function withChapters<T extends Section>(sections: T[]): { chapters: Chapter[]; sections: T[] } {
  const byEyebrow = sections.some((s) => s.eyebrow?.trim())
  const taken = new Set(sections.map((s) => normalizeAnchor(s.anchor)).filter(Boolean))
  const chapters: Chapter[] = []
  const out = sections.map((s) => {
    const heading = headingText(s.heading).replace(/\s+/g, ' ').trim()
    const name = byEyebrow ? s.eyebrow?.trim() : heading
    if (!name) return s
    let id = normalizeAnchor(s.anchor)
    if (!id) {
      const base = `part-${normalizeAnchor(name) || chapters.length + 1}`.slice(0, 50)
      id = base
      for (let n = 2; taken.has(id); n++) id = `${base}-${n}`
      taken.add(id)
    }
    chapters.push({ id, name, about: byEyebrow && heading && heading !== name ? heading : null })
    return { ...s, anchor: id }
  })
  return { chapters, sections: out }
}
