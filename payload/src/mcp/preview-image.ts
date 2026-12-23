import { readFile } from 'node:fs/promises'
import path from 'node:path'
import type { PayloadRequest } from 'payload'
import sharp from 'sharp'
import { z } from 'zod/v3'
import { fetchPhoto } from './photos'

/*
 * previewImage: lets Claude see a photo in a school's library, and how it
 * crops at its focal point, before or after changing focalX / focalY.
 * Without it Claude could only read a photo's alt text, so checking that a
 * hero keeps its subject in frame meant working from local copies (Jay,
 * 23 Dec 2026).
 *
 * Returns two small JPEGs:
 * 1. The whole photo with a 10% grid and the focal point marked.
 * 2. The photo as a cover-fit hero shows it at the focal point: desktop short
 *    (1440x400), desktop tall (1440x760) and phone (390x440), drawn exactly
 *    as the browser does with object-fit: cover and object-position x% y%.
 *
 * `focalX` / `focalY` try a focal point without saving it. Read-only: it
 * never changes the photo. The key's own access rules apply, so a key only
 * sees the photos its owner can.
 */

type Content = { type: 'text'; text: string } | { type: 'image'; data: string; mimeType: string }
type Out = { content: Content[] }
const text = (t: string): Out => ({ content: [{ type: 'text', text: t }] })

const SHEET_WIDTH = 900
/** Hero shapes to show, as a browser draws them (width x height). */
export const CROPS = [
  { label: 'Desktop, short hero', w: 1440, h: 400 },
  { label: 'Desktop, tall hero', w: 1440, h: 760 },
  { label: 'Phone', w: 390, h: 440 },
] as const

const clamp = (n: number) => Math.min(Math.max(n, 0), 100)

/**
 * The part of a w x h photo that object-fit: cover shows in a bw x bh box at
 * object-position fx% fy%: the box's fx% point lines up with the photo's.
 * In the photo's own pixels.
 */
export function coverCrop(w: number, h: number, bw: number, bh: number, fx: number, fy: number) {
  const scale = Math.max(bw / w, bh / h)
  const cw = Math.min(w, Math.round(bw / scale))
  const ch = Math.min(h, Math.round(bh / scale))
  const left = Math.round(((w - cw) * clamp(fx)) / 100)
  const top = Math.round(((h - ch) * clamp(fy)) / 100)
  return { left, top, width: cw, height: ch }
}

async function photoBytes(media: any): Promise<Buffer> {
  const url: string = media.url ?? ''
  if (/^https:\/\//i.test(url)) return (await fetchPhoto(url)).data
  // Local storage (development and tests): the file sits in the upload folder.
  const name = path.basename(String(media.filename ?? ''))
  if (!name) throw new Error('This photo has no file.')
  return readFile(path.resolve(process.env.MEDIA_DIR || 'media', name))
}

async function gridSheet(img: Buffer, w: number, h: number, fx: number, fy: number): Promise<Buffer> {
  const sw = SHEET_WIDTH
  const sh = Math.round((h / w) * sw)
  const steps = Array.from({ length: 9 }, (_, i) => ({ n: (i + 1) * 10, x: Math.round((sw * (i + 1)) / 10), y: Math.round((sh * (i + 1)) / 10) }))
  const lines = steps.map((s) => `<line x1="${s.x}" y1="0" x2="${s.x}" y2="${sh}"/><line x1="0" y1="${s.y}" x2="${sw}" y2="${s.y}"/>`).join('')
  const labels = steps.map((s) => `<text x="${s.x + 3}" y="14">${s.n}</text><text x="3" y="${s.y - 3}">${s.n}</text>`).join('')
  const cx = (sw * clamp(fx)) / 100
  const cy = (sh * clamp(fy)) / 100
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${sw}" height="${sh}">
<g stroke="#ffe600" stroke-opacity="0.75" stroke-width="1">${lines}</g>
<g fill="#ff2d2d" font-family="sans-serif" font-size="12" font-weight="700" paint-order="stroke" stroke="#000" stroke-width="2">${labels}</g>
<circle cx="${cx}" cy="${cy}" r="11" fill="none" stroke="#fff" stroke-width="5"/>
<circle cx="${cx}" cy="${cy}" r="11" fill="none" stroke="#ff2d2d" stroke-width="3"/>
</svg>`
  return sharp(img)
    .resize(sw, sh)
    .composite([{ input: Buffer.from(svg) }])
    .jpeg({ quality: 72 })
    .toBuffer()
}

async function cropSheet(img: Buffer, w: number, h: number, fx: number, fy: number): Promise<Buffer> {
  // Desktop crops stacked on the left at 1/3 size; the phone crop on the right.
  const scale = 1 / 3
  const tiles = await Promise.all(
    CROPS.map(async (c) => {
      const tw = Math.round(c.w * scale)
      const th = Math.round(c.h * scale)
      const buf = await sharp(img).extract(coverCrop(w, h, c.w, c.h, fx, fy)).resize(tw, th).toBuffer()
      return { ...c, tw, th, buf }
    }),
  )
  const [short, tall, phone] = tiles
  const gap = 12
  const label = 18
  const leftH = label + short.th + gap + label + tall.th
  const width = short.tw + gap + phone.tw
  const height = Math.max(leftH, label + phone.th)
  const labels = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-family="sans-serif" font-size="12" fill="#333">
<text x="0" y="13">${short.label}</text>
<text x="0" y="${label + short.th + gap + 13}">${tall.label}</text>
<text x="${short.tw + gap}" y="13">${phone.label}</text></svg>`
  return sharp({ create: { width, height, channels: 3, background: '#ffffff' } })
    .composite([
      { input: Buffer.from(labels), left: 0, top: 0 },
      { input: short.buf, left: 0, top: label },
      { input: tall.buf, left: 0, top: label + short.th + gap + label },
      { input: phone.buf, left: short.tw + gap, top: label },
    ])
    .jpeg({ quality: 72 })
    .toBuffer()
}

export const previewImage = {
  name: 'previewImage',
  description:
    "See a photo from a school's library and how hero sections crop it at its focal point (desktop short, desktop tall, phone). Give `media` (id). Pass `focalX` / `focalY` (0-100) to try a focal point without saving it; save one with updateMedia. Read-only.",
  parameters: {
    media: z.union([z.string(), z.number()]),
    focalX: z.number().min(0).max(100).optional(),
    focalY: z.number().min(0).max(100).optional(),
  } as any,
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<Out> => {
    const id = String(args.media ?? '')
    if (!/^\d+$/.test(id)) return text('Give the photo’s media id.')
    const media: any = await req.payload
      .findByID({ collection: 'media', id: Number(id), depth: 0, overrideAccess: false, user: req.user, req })
      .catch(() => null)
    if (!media) return text('No photo with that id that this key can see.')
    if (!String(media.mimeType ?? '').startsWith('image/')) return text('That item isn’t a photo.')

    let img: Buffer
    try {
      img = await sharp(await photoBytes(media)).rotate().toBuffer()
    } catch (e: any) {
      return text(`Couldn't load the photo: ${e?.message ?? e}`)
    }
    const meta = await sharp(img).metadata()
    const w = meta.width ?? 0
    const h = meta.height ?? 0
    if (!w || !h) return text('Couldn’t read the photo’s size.')

    const saved = media.focalX != null && media.focalY != null
    const fx = clamp(Number(args.focalX ?? media.focalX ?? 50))
    const fy = clamp(Number(args.focalY ?? media.focalY ?? 50))
    const trying = args.focalX != null || args.focalY != null

    const [grid, crops] = await Promise.all([gridSheet(img, w, h, fx, fy), cropSheet(img, w, h, fx, fy)])
    const summary = [
      `Photo ${media.id}: ${media.alt ?? media.filename} (${media.width ?? w}x${media.height ?? h}).`,
      trying
        ? `Showing focal point ${fx}, ${fy} (not saved; saved is ${saved ? `${media.focalX}, ${media.focalY}` : 'none, so the centre'}).`
        : `Focal point ${saved ? `${fx}, ${fy}` : 'not set (the centre)'}.`,
      'First image: the whole photo, 10% grid, focal point circled. Second: how cover heroes crop it there.',
    ].join(' ')
    return {
      content: [
        { type: 'text', text: summary },
        { type: 'image', data: grid.toString('base64'), mimeType: 'image/jpeg' },
        { type: 'image', data: crops.toString('base64'), mimeType: 'image/jpeg' },
      ],
    }
  },
}
