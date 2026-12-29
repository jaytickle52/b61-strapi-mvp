import escapeHTML from 'escape-html'
import { convertLexicalToHTML } from '@payloadcms/richtext-lexical/html'
import { sanitizeUrl } from 'payload/shared'
import { resolveLink } from '@/b61/lib/media'
import { internalHref } from '@/b61/kit/render/converters'
import type { Urls } from './urls'

/*
 * News bodies, event descriptions and staff bios as plain HTML for the school
 * app: simple tags the app styles itself, no website classes, full addresses.
 * The website's own version is b61/kit/render/converters.tsx; a new block in
 * descriptionEditor() needs a line in both.
 */
export function bodyHtml(value: unknown, urls: Urls): string | null {
  if (!value || typeof value !== 'object' || !(value as any).root) return null

  const anchor = (href: string | null, inner: string) => {
    const full = urls.link(href)
    return full ? `<a href="${escapeHTML(sanitizeUrl(full))}">${inner}</a>` : inner
  }
  const inner = ({ node, nodesToHTML }: any) => nodesToHTML({ nodes: node.children }).join('')
  const text = (v: unknown) => escapeHTML(String(v)).replace(/\r?\n/g, '<br>')

  const html = convertLexicalToHTML({
    data: value as any,
    disableContainer: true,
    converters: ({ defaultConverters }: any) => ({
      ...defaultConverters,
      autolink: (a: any) => anchor(a.node.fields?.url, inner(a)),
      link: (a: any) => anchor(a.node.fields?.linkType === 'internal' ? internalHref(a.node) : a.node.fields?.url, inner(a)),
      list: (a: any) => {
        const tag = a.node.listType === 'number' ? 'ol' : 'ul'
        return `<${tag}${a.node.listType === 'check' ? ' class="checklist"' : ''}>${inner(a)}</${tag}>`
      },
      listitem: (a: any) =>
        `<li${a.parent?.listType === 'check' ? ` class="${a.node.checked ? 'done' : 'todo'}"` : ''}>${inner(a)}</li>`,
      table: (a: any) => `<table>${inner(a)}</table>`,
      tablerow: (a: any) => `<tr>${inner(a)}</tr>`,
      tablecell: (a: any) => {
        const tag = (a.node.headerState ?? 0) > 0 ? 'th' : 'td'
        const span = (name: string, n: unknown) => (Number(n) > 1 ? ` ${name}="${Number(n)}"` : '')
        return `<${tag}${span('colspan', a.node.colSpan)}${span('rowspan', a.node.rowSpan)}>${inner(a)}</${tag}>`
      },
      upload: ({ node }: any) => {
        const doc = node.value
        if (!doc || typeof doc !== 'object') return ''
        const src = urls.file(doc.sizes?.wide?.url || doc.url)
        if (!src) return ''
        if (!String(doc.mimeType ?? '').startsWith('image')) return `<p><a href="${escapeHTML(src)}">${escapeHTML(doc.filename ?? 'Open file')}</a></p>`
        return `<img src="${escapeHTML(src)}" alt="${escapeHTML(doc.alt ?? '')}">`
      },
      blocks: {
        emphasis: ({ node }: any) => (node.fields?.text ? `<p class="emphasis">${text(node.fields.text)}</p>` : ''),
        pullQuoteText: ({ node }: any) => {
          const f = node.fields ?? {}
          if (!f.text) return ''
          return `<blockquote><p>${text(f.text)}</p>${f.attribution ? `<cite>${text(f.attribution)}</cite>` : ''}</blockquote>`
        },
        callout: ({ node }: any) => {
          const f = node.fields ?? {}
          if (!f.title && !f.text) return ''
          const tone = f.tone === 'important' || f.tone === 'celebrate' ? f.tone : 'note'
          const more = f.linkLabel ? anchor(resolveLink(f.link).href, text(f.linkLabel)) : ''
          return `<div class="callout ${tone}">${f.title ? `<p><strong>${text(f.title)}</strong></p>` : ''}${f.text ? `<p>${text(f.text)}</p>` : ''}${more ? `<p>${more}</p>` : ''}</div>`
        },
        bodyButton: ({ node }: any) => {
          const f = node.fields ?? {}
          const href = f.label ? urls.link(resolveLink(f.link).href) : null
          return href ? `<p class="button"><a href="${escapeHTML(sanitizeUrl(href))}">${text(f.label)}</a></p>` : ''
        },
      },
      // A block the app doesn't know yet is left out rather than shown as "unknown node".
      unknown: () => '',
    }),
  })
  return html || null
}
