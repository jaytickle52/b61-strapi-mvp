import { lookup as dnsLookup, type LookupAddress } from 'node:dns'
import https from 'node:https'
import { BlockList, isIP } from 'node:net'
import type { PayloadRequest } from 'payload'
import { z } from 'zod/v3'
import sharp from 'sharp'
import { canUseSchool, idOf } from '../access'

/*
 * uploadPhoto: adds a photo to a school's photo library from a web address,
 * so Claude can place a school's own photos (or licensed stock) while building
 * its site. Payload's MCP tools can't upload files, so this fetches the image
 * on the server.
 *
 * Safety, because the server fetches an address it's given:
 * - https only, and only to public addresses: every connection, including
 *   each redirect, is checked against private, loopback and link-local ranges
 *   at connect time (so a name that changes address mid-request can't slip through);
 * - at most 3 redirects, 25 MB and 30 seconds;
 * - only JPEG, PNG, WebP, GIF, AVIF or SVG; the photo then goes through the
 *   normal Media rules (resizing, alt text, the school's own library);
 * - an SVG (usually a logo) can carry scripts, so it's never stored: it's drawn
 *   as a PNG on a see-through background and the PNG is saved.
 */

type Out = { content: { type: 'text'; text: string }[] }
const text = (t: string): Out => ({ content: [{ type: 'text', text: t }] })

export const MAX_BYTES = 25 * 1024 * 1024
const TIMEOUT_MS = 30_000
const MAX_REDIRECTS = 3
const TYPES: Record<string, string> = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'image/gif': 'gif', 'image/avif': 'avif' }

const blocked = new BlockList()
for (const [net, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12],
  ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4],
] as [string, number][]) blocked.addSubnet(net, bits, 'ipv4')
for (const [net, bits] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as [string, number][])
  blocked.addSubnet(net, bits, 'ipv6')

/** True for an address the server must never fetch from. */
export function isPrivateAddress(address: string): boolean {
  // An IPv4 address written as IPv6 (::ffff:10.0.0.1) is judged as the IPv4 address.
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address)
  if (mapped) return isPrivateAddress(mapped[1])
  // NAT64 (64:ff9b::/96) and other IPv6 forms of IPv4 are refused outright.
  if (/^64:ff9b:/i.test(address) || /^::ffff:/i.test(address)) return true
  const family = isIP(address)
  if (!family) return true
  return blocked.check(address, family === 6 ? 'ipv6' : 'ipv4')
}

/** A DNS lookup that refuses private addresses, used for every connection. */
const safeLookup: typeof dnsLookup = ((hostname: string, options: any, callback: any) => {
  const cb = typeof options === 'function' ? options : callback
  const opts = typeof options === 'function' ? {} : options
  dnsLookup(hostname, { ...opts, all: true }, (err, addresses) => {
    if (err) return cb(err)
    const list = addresses as unknown as LookupAddress[]
    const bad = list.find((a) => isPrivateAddress(a.address))
    if (bad || !list.length) return cb(Object.assign(new Error(`${hostname} isn't a public address`), { code: 'EBLOCKED' }))
    if (opts.all) cb(null, list)
    else cb(null, list[0].address, list[0].family)
  })
}) as any

/** Checks the address itself before any network call (https, no literal private IPs, no credentials). */
export function checkPhotoUrl(raw: string): URL {
  let url: URL
  try {
    url = new URL(raw)
  } catch {
    throw new Error('That isn’t a web address.')
  }
  if (url.protocol !== 'https:') throw new Error('Only https:// addresses can be fetched.')
  if (url.username || url.password) throw new Error('Addresses with a username or password can’t be fetched.')
  const host = url.hostname.replace(/^\[|\]$/g, '')
  if (isIP(host) && isPrivateAddress(host)) throw new Error('That address isn’t public.')
  if (/^(localhost|.*\.local|.*\.internal)$/i.test(host)) throw new Error('That address isn’t public.')
  return url
}

/**
 * Decides whether a response is a file we take: given its Content-Type and
 * address, returns the type to save it as, or null to refuse it.
 */
export type Accept = (type: string, url: URL) => string | null

/** Photos: the Content-Type must be one of the photo types. */
const SVG = 'image/svg+xml'
const acceptPhoto: Accept = (type) => (TYPES[type] || type === SVG ? type : null)

const SVG_MAX_BYTES = 2 * 1024 * 1024
const SVG_EDGE = 1600

/** Draws an SVG as a PNG, 1600px on its long side whatever size it was saved at. */
export async function svgToPng(svg: Buffer): Promise<Buffer> {
  if (svg.length > SVG_MAX_BYTES) throw new Error('That SVG is over 2 MB. Send a PNG instead.')
  try {
    const { width = 0, height = 0 } = await sharp(svg).metadata()
    const edge = Math.max(width, height)
    if (!edge) throw new Error('no size')
    // 72 is the density an SVG is measured at; drawing at a higher one keeps small logos sharp.
    const density = Math.min(100_000, Math.max(1, (72 * SVG_EDGE) / edge))
    return await sharp(svg, { density }).resize({ width: SVG_EDGE, height: SVG_EDGE, fit: 'inside' }).png().toBuffer()
  } catch {
    throw new Error('That SVG couldn’t be read. Send a PNG with a see-through background instead.')
  }
}

function getOnce(
  url: URL,
  deadline: number,
  accept: Accept,
  refuse: (type: string) => string,
  acceptHeader: string,
): Promise<{ status: number; location?: string; type: string; body?: Buffer }> {
  return new Promise((resolve, reject) => {
    const req = https.get(url, { lookup: safeLookup, timeout: Math.max(1, deadline - Date.now()), headers: { accept: acceptHeader, 'user-agent': 'Banner61-Schools/1.0' } }, (res) => {
      const status = res.statusCode ?? 0
      const header = String(res.headers['content-type'] ?? '').split(';')[0].trim().toLowerCase()
      if (status >= 300 && status < 400) {
        res.resume()
        return resolve({ status, location: res.headers.location, type: header })
      }
      if (status !== 200) {
        res.resume()
        return reject(new Error(`The address answered ${status}.`))
      }
      const type = accept(header, url)
      if (!type) {
        res.resume()
        return reject(new Error(refuse(header)))
      }
      const declared = Number(res.headers['content-length'] ?? 0)
      if (declared > MAX_BYTES) {
        res.destroy()
        return reject(new Error('That file is over 25 MB.'))
      }
      const chunks: Buffer[] = []
      let size = 0
      res.on('data', (c: Buffer) => {
        size += c.length
        if (size > MAX_BYTES) {
          res.destroy()
          reject(new Error('That file is over 25 MB.'))
        } else chunks.push(c)
      })
      res.on('end', () => resolve({ status, type, body: Buffer.concat(chunks) }))
      res.on('error', reject)
    })
    req.on('timeout', () => req.destroy(new Error('The file took too long to download.')))
    req.on('error', (e: any) => reject(e?.code === 'EBLOCKED' ? new Error('That address isn’t public.') : e))
  })
}

/** Downloads a file from a public https address, following up to 3 redirects. */
export async function fetchFile(
  raw: string,
  accept: Accept,
  refuse: (type: string) => string,
  acceptHeader = '*/*',
): Promise<{ data: Buffer; mimetype: string; url: URL }> {
  let url = checkPhotoUrl(raw)
  const deadline = Date.now() + TIMEOUT_MS
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const r = await getOnce(url, deadline, accept, refuse, acceptHeader)
    if (r.location) {
      if (hop === MAX_REDIRECTS) throw new Error('Too many redirects.')
      url = checkPhotoUrl(new URL(r.location, url).toString())
      continue
    }
    return { data: r.body!, mimetype: r.type, url }
  }
  throw new Error('Too many redirects.')
}

/** A safe file name (without extension) from the last part of an address. */
export const baseName = (url: URL, fallback: string) =>
  decodeURIComponent(url.pathname.split('/').pop() || fallback).replace(/\.[a-z0-9]+$/i, '').replace(/[^a-zA-Z0-9-_]+/g, '-').slice(0, 60) || fallback

/** Downloads a photo from a public https address, following up to 3 redirects. */
export async function fetchPhoto(raw: string): Promise<{ data: Buffer; mimetype: string; name: string }> {
  const file = await fetchFile(raw, acceptPhoto, (type) => `That isn’t a photo (${type || 'unknown type'}). JPEG, PNG, WebP, GIF, AVIF or SVG only.`, 'image/*')
  if (file.mimetype === SVG) return { data: await svgToPng(file.data), mimetype: 'image/png', name: `${baseName(file.url, 'logo')}.png` }
  return { data: file.data, mimetype: file.mimetype, name: `${baseName(file.url, 'photo')}.${TYPES[file.mimetype]}` }
}

export const uploadPhoto = {
  name: 'uploadPhoto',
  description:
    "Add a photo to a school's photo library from a public https address (a school's shared photo, or a licensed stock photo's download link). An SVG logo works too: it's saved as a large PNG on a see-through background. Give `school` (id), `url` and `alt` (what the photo shows, one sentence); `credit` and `caption` are optional. Returns the new photo's id, to use as `image` in page sections.",
  parameters: {
    school: z.union([z.string(), z.number()]),
    url: z.string(),
    alt: z.string(),
    credit: z.string().optional(),
    caption: z.string().optional(),
  } as any,
  handler: async (args: Record<string, unknown>, req: PayloadRequest): Promise<Out> => {
    try {
      const school = idOf(args.school)
      if (school == null) return text('Give the school id.')
      if (!canUseSchool(req.user, school)) return text('You don’t have access to that school.')
      const alt = String(args.alt ?? '').trim()
      if (!alt) return text('Give alt text: what the photo shows, in one sentence.')
      const file = await fetchPhoto(String(args.url ?? ''))
      const doc: any = await (req.payload.create as any)({
        collection: 'media',
        data: {
          school,
          alt: alt.slice(0, 300),
          ...(args.credit ? { credit: String(args.credit).slice(0, 200) } : {}),
          ...(args.caption ? { caption: String(args.caption).slice(0, 300) } : {}),
        },
        file: { data: file.data, mimetype: file.mimetype, name: file.name, size: file.data.length },
        depth: 0,
        overrideAccess: false,
        user: req.user,
        req,
      })
      return text(`Photo added: id ${doc.id} (${doc.filename}${doc.width ? `, ${doc.width}×${doc.height}` : ''}). Use it as "image": ${doc.id} in a section.`)
    } catch (e: any) {
      return text(`Couldn't add the photo: ${e?.message ?? e}`)
    }
  },
}
