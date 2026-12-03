import type { PayloadRequest } from 'payload'

/** The address this request came in on (for editor and site links). */
export const originOf = (req: PayloadRequest): string => {
  const h = req.headers
  const host = (h.get('x-forwarded-host') ?? h.get('host') ?? 'localhost:3000').split(',')[0].trim()
  const proto = (h.get('x-forwarded-proto') ?? (/^(localhost|127\.)/.test(host) ? 'http' : 'https')).split(',')[0].trim()
  return `${proto}://${host}`
}
