import type { PayloadRequest } from 'payload'
import { z } from 'zod/v3'
import { canUseSchool, idOf } from '../access'
import { baseName, fetchFile, type Accept } from './photos'

/*
 * uploadDocument: adds a file to a school's Documents, so Claude can put in a
 * school's brand fonts (School settings > Look > Brand fonts) or a PDF to link
 * to while it builds the site. Payload's MCP tools can't upload files.
 *
 * The file comes either from a public https address (fetched with the same
 * safety checks as uploadPhoto: public addresses only, 3 redirects, 25 MB,
 * 30 seconds) or as base64 in the call itself (up to 3 MB, so a font file
 * Claude already has, e.g. from a design canvas, needs no public address).
 * Only the kinds of file Documents takes are accepted; the normal Documents
 * rules then apply.
 */

type Out = { content: { type: 'text'; text: string }[] }
const text = (t: string): Out => ({ content: [{ type: 'text', text: t }] })

/** File kinds Documents takes, by extension. Keep in step with Documents' mimeTypes. */
export const DOC_TYPES: Record<string, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ics: 'text/calendar',
  txt: 'text/plain',
  woff: 'font/woff',
  woff2: 'font/woff2',
  otf: 'font/otf',
  ttf: 'font/ttf',
}
const KINDS = 'PDF, Word, Excel, PowerPoint, calendar (.ics), text, or a font (WOFF, WOFF2, OTF, TTF)'
const FONT_EXTS = new Set(['woff', 'woff2', 'otf', 'ttf'])

/** Base64 files sent in the call: kept well under the 4.5 MB request limit on Vercel. */
export const MAX_INLINE_BYTES = 3 * 1024 * 1024

const extOf = (name: string) => (/\.([a-z0-9]+)$/i.exec(name)?.[1] ?? '').toLowerCase()

/** Servers often send fonts and office files as a generic type; then the file name decides. */
const GENERIC = new Set(['', 'application/octet-stream', 'binary/octet-stream', 'application/x-download', 'application/download', 'application/force-download'])

export const acceptDocument: Accept = (type, url) => {
  const ext = extOf(url.pathname)
  // Some hosts send fonts and office files as plain text or a generic type: then the file name decides.
  if ((GENERIC.has(type) || type === 'text/plain') && DOC_TYPES[ext]) return DOC_TYPES[ext]
  if (Object.values(DOC_TYPES).includes(type)) return type
  // Other names servers use for fonts.
  if (/^(application\/(x-)?font-|application\/vnd\.ms-opentype|font\/)/.test(type) && FONT_EXTS.has(ext)) return DOC_TYPES[ext]
  return null
}

/** The first bytes of each font format, so a file named .woff is really a font. */
function looksLikeFont(ext: string, data: Buffer): boolean {
  if (data.length < 4) return false
  const head = data.subarray(0, 4).toString('latin1')
  if (ext === 'woff') return head === 'wOFF'
  if (ext === 'woff2') return head === 'wOF2'
  if (ext === 'otf' || ext === 'ttf') return head === 'OTTO' || head === 'true' || data.readUInt32BE(0) === 0x00010000
  return true
}

export const uploadDocument = {
  name: 'uploadDocument',
  description:
    "Add a file to a school's Documents: a brand font (WOFF, WOFF2, OTF, TTF) to use in School settings > brandFonts, or a PDF / office file to link to. Give `school` (id) and `title`, then EITHER `url` (a public https address) OR `data` (the file as base64, up to 3 MB) with `filename` (e.g. \"DINPro-Bold.woff2\"). `description` is optional. Returns the new document's id.",
  parameters: {
    school: z.union([z.string(), z.number()]),
    title: z.string(),
    url: z.string().optional(),
    data: z.string().optional(),
    filename: z.string().optional(),
    description: z.string().optional(),
  } as any,
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<Out> => {
    try {
      const school = idOf(args.school)
      if (school == null) return text('Give the school id.')
      if (!canUseSchool(req.user, school)) return text('You don’t have access to that school.')
      const title = String(args.title ?? '').trim()
      if (!title) return text('Give a title, e.g. "DIN Pro Bold (font)".')
      const hasUrl = typeof args.url === 'string' && args.url.trim() !== ''
      const hasData = typeof args.data === 'string' && args.data.trim() !== ''
      if (hasUrl === hasData) return text('Give either `url` or `data` (with `filename`), not both.')

      let file: { data: Buffer; mimetype: string; name: string }
      if (hasUrl) {
        const got = await fetchFile(String(args.url), acceptDocument, (type) => `That isn’t a file Documents takes (${type || 'unknown type'}). ${KINDS} only.`)
        const ext = Object.entries(DOC_TYPES).find(([, m]) => m === got.mimetype)?.[0] ?? 'bin'
        const fromName = extOf(got.url.pathname)
        // Keep the address's extension when it agrees with the type (docx vs doc share no type, but woff2 vs woff don't either).
        file = { data: got.data, mimetype: got.mimetype, name: `${baseName(got.url, 'document')}.${DOC_TYPES[fromName] === got.mimetype ? fromName : ext}` }
      } else {
        const filename = String(args.filename ?? '').trim()
        const ext = extOf(filename)
        if (!DOC_TYPES[ext]) return text(`Give a \`filename\` ending in one of: ${Object.keys(DOC_TYPES).join(', ')}.`)
        const raw = String(args.data).replace(/^data:[^,]*,/, '').replace(/\s+/g, '')
        if (!/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) return text('`data` must be the file as base64.')
        if (Math.floor((raw.length * 3) / 4) > MAX_INLINE_BYTES + 3) return text('That file is over 3 MB. Give a public `url` instead.')
        const data = Buffer.from(raw, 'base64')
        if (!data.length) return text('`data` is empty.')
        const base = filename.replace(/\.[a-z0-9]+$/i, '').replace(/[^a-zA-Z0-9-_]+/g, '-').slice(0, 60) || 'document'
        file = { data, mimetype: DOC_TYPES[ext], name: `${base}.${ext}` }
      }
      const ext = extOf(file.name)
      if (FONT_EXTS.has(ext) && !looksLikeFont(ext, file.data)) return text(`That file isn’t a ${ext.toUpperCase()} font.`)
      if (ext === 'pdf' && file.data.subarray(0, 5).toString('latin1') !== '%PDF-') return text('That file isn’t a PDF.')

      const doc: any = await (req.payload.create as any)({
        collection: 'documents',
        data: {
          school,
          title: title.slice(0, 200),
          ...(args.description ? { description: String(args.description).slice(0, 500) } : {}),
        },
        file: { data: file.data, mimetype: file.mimetype, name: file.name, size: file.data.length },
        depth: 0,
        overrideAccess: false,
        user: req.user,
        req,
      })
      const fontHint = FONT_EXTS.has(ext)
        ? ` To use it, add {"family": "<family name>", "file": ${doc.id}, "weight": 400, "style": "normal"} to brandFonts in School settings (one row per weight: weight 100 to 900, style normal or italic), then set headingFontBrand / bodyFontBrand / uiFontBrand to the family name.`
        : ''
      return text(`Document added: id ${doc.id} (${doc.filename}).${fontHint}`)
    } catch (e: any) {
      return text(`Couldn't add the document: ${e?.message ?? e}`)
    }
  },
}
