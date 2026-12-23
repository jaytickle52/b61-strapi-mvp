/*
 * Schoolbox themes: two sections in a row never share a colour (Jay, 23 Dec
 * 2026). Same-coloured neighbours read as one section with a big empty gap in
 * it, so the second one is drawn on the other light ground instead: page
 * colour becomes the light wash, and the wash becomes the page colour. Only
 * the drawing changes; what the editor saved stays as it is. Custom (Classic)
 * sites are left alone: Banner 61 picks every surface there by hand.
 */

type Section = { blockType?: string; surface?: string | null; [k: string]: any }

/** The ground a section shows, or null when it can't touch its neighbour (a photo, or cards pulled up over the band above). */
function groundOf(s: Section): string | null {
  if (s.blockType === 'b61Hero') return null
  if (s.pullUp) return null
  if (s.image && (s.blockType === 'b61Section' || s.blockType === 'b61Cta')) return null
  // CTA and Stats bands start on the light wash when nobody has picked a surface.
  const fallback = s.blockType === 'b61Cta' || s.blockType === 'b61StatsBand' ? 'soft' : 'none'
  const v = s.surface || fallback
  return v === 'plain' ? 'none' : v
}

/** Elements with no surface of their own: they sit on the page colour. */
const FIXED = new Set(['b61Divider', 'b61ButtonBar', 'b61FramedImage'])

/** `start`: the ground of whatever is above the first section (the page title band is a light wash). */
export function alternateSurfaces<T extends Section>(sections: T[], start: string | null = null): T[] {
  let above = start
  return sections.map((s) => {
    const ground = groundOf(s)
    if (ground === null || ground !== above || FIXED.has(s.blockType ?? '')) {
      above = ground
      return s
    }
    const next = ground === 'soft' ? 'none' : 'soft'
    above = next
    // White cards with no border would vanish on the page colour.
    const cards = next === 'none' && s.cardStyle === 'flat' ? { cardStyle: 'bordered' } : {}
    return { ...s, ...cards, surface: next }
  })
}
