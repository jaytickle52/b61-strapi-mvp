/*
 * Headings in Title Case for a theme that asks for it (Bold; Jay, 23 Dec
 * 2026: all capitals felt like shouting). Done to the words rather than with
 * CSS, which would also capitalise "at", "the" and "of". Editors keep typing
 * headings as sentences; only the page shows the capitals.
 */
const SMALL = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor', 'of', 'on', 'or', 'over', 'the', 'to', 'up', 'via', 'vs', 'with'])

export function titleCase(text: string): string {
  const words = text.split(/(\s+)/)
  const last = words.reduce((n, w, i) => (/\S/.test(w) ? i : n), 0)
  let start = true // the first word, and the first after a full stop, colon or question
  return words
    .map((w, i) => {
      if (!/\S/.test(w)) return w
      const bare = w.toLowerCase().replace(/[^a-z]/g, '')
      const keep = !start && i !== last && SMALL.has(bare) && w === w.toLowerCase()
      start = /[.:!?]["'”’)]*$/.test(w)
      if (keep) return w
      // First letter, and the first after a hyphen; "2nd" and "K-12" stay as typed.
      return w.replace(/(^|[-–—/("“‘'])([a-zà-ÿ])/g, (_, a, b) => a + b.toUpperCase())
    })
    .join('')
}

/** Every text node inside a heading typed in the heading editor. */
const inHeading = (n: any): any =>
  Array.isArray(n)
    ? n.map(inHeading)
    : n && typeof n === 'object'
      ? n.type === 'text' && typeof n.text === 'string'
        ? { ...n, text: titleCase(n.text) }
        : { ...n, ...(n.root ? { root: inHeading(n.root) } : {}), ...(n.children ? { children: inHeading(n.children) } : {}) }
      : n

/** Section headings and card titles, at any depth (a Section or Tabs holds other elements). */
export function titleCaseHeadings<T>(value: T, key = ''): T {
  if (Array.isArray(value)) {
    if (key === 'heading') return value.map((l: any) => (l && typeof l.text === 'string' ? { ...l, text: titleCase(l.text) } : l)) as T
    if (key === 'cards') return value.map((c: any) => (c && typeof c.title === 'string' ? { ...c, title: titleCase(c.title) } : c)) as T
    return value.map((v) => titleCaseHeadings(v)) as T
  }
  if (!value || typeof value !== 'object') return value
  const o = value as Record<string, any>
  // A subhead typed in running text.
  if (o.type === 'heading' && Array.isArray(o.children)) return { ...o, children: o.children.map((c: any) => (typeof c?.text === 'string' ? { ...c, text: titleCase(c.text) } : c)) } as T
  if (key === 'heading') return inHeading(o)
  if (typeof o.mimeType === 'string') return value // a photo
  return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, titleCaseHeadings(v, k)])) as T
}
