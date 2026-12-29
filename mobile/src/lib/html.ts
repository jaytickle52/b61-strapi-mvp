import { parseDocument } from 'htmlparser2'

/*
 * News bodies, event descriptions and staff bios arrive as simple HTML
 * (payload/src/app-api/html.ts). This turns it into blocks the app draws with
 * native text, so there is no web page inside the app.
 */
export type Span = { text: string; bold?: boolean; italic?: boolean; underline?: boolean; strike?: boolean; href?: string }
export type Block =
  | { type: 'text'; style: 'p' | 'h2' | 'h3' | 'emphasis' | 'cite'; spans: Span[] }
  | { type: 'list'; kind: 'bullet' | 'number' | 'check'; items: { done: boolean; blocks: Block[] }[] }
  | { type: 'quote'; blocks: Block[] }
  | { type: 'callout'; tone: 'note' | 'important' | 'celebrate'; blocks: Block[] }
  | { type: 'image'; src: string; alt: string }
  | { type: 'button'; label: string; href: string }
  | { type: 'table'; rows: { header: boolean; spans: Span[] }[][] }
  | { type: 'rule' }

type Marks = Omit<Span, 'text'>

const BLOCKS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'ul', 'ol', 'blockquote', 'div', 'img', 'table', 'hr', 'cite'])
const classOf = (n: any): string[] => (n.attribs?.class ?? '').split(/\s+/)

function spansOf(nodes: any[], marks: Marks = {}): Span[] {
  return nodes.flatMap((n): Span[] => {
    if (n.type === 'text') return n.data ? [{ ...marks, text: n.data.replace(/\s+/g, ' ') }] : []
    if (n.type !== 'tag') return []
    if (n.name === 'br') return [{ ...marks, text: '\n' }]
    const style = n.attribs?.style ?? ''
    const next: Marks = { ...marks }
    if (n.name === 'strong' || n.name === 'b') next.bold = true
    if (n.name === 'em' || n.name === 'i') next.italic = true
    if (/underline/.test(style)) next.underline = true
    if (/line-through/.test(style)) next.strike = true
    if (n.name === 'a' && n.attribs?.href && n.attribs.href !== '#') next.href = n.attribs.href
    return spansOf(n.children ?? [], next)
  })
}

const hasWords = (spans: Span[]) => spans.some((s) => s.text.trim())

function blocksOf(nodes: any[]): Block[] {
  const out: Block[] = []
  let loose: any[] = []
  const flush = () => {
    const spans = spansOf(loose)
    if (hasWords(spans)) out.push({ type: 'text', style: 'p', spans })
    loose = []
  }
  const text = (style: 'p' | 'h2' | 'h3' | 'emphasis' | 'cite', n: any) => {
    // A photo dropped inside a paragraph stands on its own.
    if (n.children.some((c: any) => BLOCKS.has(c.name))) return void out.push(...blocksOf(n.children))
    const spans = spansOf(n.children)
    if (hasWords(spans)) out.push({ type: 'text', style, spans })
  }

  for (const n of nodes) {
    if (n.type !== 'tag' || !BLOCKS.has(n.name)) {
      if (n.type === 'text' || n.type === 'tag') loose.push(n)
      continue
    }
    flush()
    const cls = classOf(n)
    if (n.name === 'p' && cls.includes('button')) {
      const a = spansOf(n.children).filter((s) => s.href)
      if (a.length) out.push({ type: 'button', label: a.map((s) => s.text).join(''), href: a[0].href! })
    } else if (n.name === 'p') text(cls.includes('emphasis') ? 'emphasis' : 'p', n)
    else if (n.name === 'cite') text('cite', n)
    else if (/^h[12]$/.test(n.name)) text('h2', n)
    else if (/^h[3-6]$/.test(n.name)) text('h3', n)
    else if (n.name === 'hr') out.push({ type: 'rule' })
    else if (n.name === 'img') n.attribs.src && out.push({ type: 'image', src: n.attribs.src, alt: n.attribs.alt ?? '' })
    else if (n.name === 'blockquote') out.push({ type: 'quote', blocks: blocksOf(n.children) })
    else if (n.name === 'ul' || n.name === 'ol') {
      out.push({
        type: 'list',
        kind: n.name === 'ol' ? 'number' : cls.includes('checklist') ? 'check' : 'bullet',
        items: n.children
          .filter((c: any) => c.name === 'li')
          .map((li: any) => ({ done: classOf(li).includes('done'), blocks: blocksOf(li.children) })),
      })
    } else if (n.name === 'table') {
      const cells = (row: any) => row.children.filter((c: any) => c.name === 'td' || c.name === 'th')
      const rows = (node: any): any[] => (node.children ?? []).flatMap((c: any) => (c.name === 'tr' ? [c] : rows(c)))
      out.push({ type: 'table', rows: rows(n).map((r) => cells(r).map((c: any) => ({ header: c.name === 'th', spans: spansOf(c.children) }))) })
    } else if (cls.includes('callout')) {
      out.push({ type: 'callout', tone: cls.includes('important') ? 'important' : cls.includes('celebrate') ? 'celebrate' : 'note', blocks: blocksOf(n.children) })
    } else out.push(...blocksOf(n.children))
  }
  flush()
  return out
}

export const htmlBlocks = (html: string): Block[] => blocksOf(parseDocument(html).children as any[])
