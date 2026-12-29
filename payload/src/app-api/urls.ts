import type { School } from '@/payload-types'

/*
 * Addresses for the school app. The app isn't on the website, so every link
 * and photo it gets has to be a full address.
 */

/** The address this request came in on, e.g. https://websites.banner61.com. */
export function requestOrigin(req: Request): string {
  const first = (name: string) => req.headers.get(name)?.split(',')[0].trim()
  const host = first('x-forwarded-host') ?? first('host') ?? 'localhost'
  const proto = first('x-forwarded-proto') ?? (/^(localhost|127\.)/.test(host) ? 'http' : 'https')
  return `${proto}://${host}`
}

export type Urls = {
  /** A page or link on the school's website, or any outside link. Null when there is nothing to open. */
  link: (href: string | null | undefined) => string | null
  /** An uploaded photo or file. */
  file: (url: string | null | undefined) => string | null
}

/** A web, email, phone or text link; "www.example.org" gets its https://. Anything else (javascript:, "about") is dropped. */
export function outside(to: string): string | null {
  const full = to.startsWith('//') ? `https:${to}` : /^www\./i.test(to) ? `https://${to}` : to
  if (!/^(https?:\/\/|mailto:|tel:|sms:)/i.test(full)) return null
  return URL.canParse(full) ? full : null
}

const isPath = (s: string) => s.startsWith('/') && !s.startsWith('//')

export function urlsFor(school: Pick<School, 'slug' | 'domains'>, origin: string): Urls {
  const own = school.domains?.[0]?.domain?.replace(/^https?:\/\//, '').replace(/\/+$/, '')
  const file: Urls['file'] = (url) => (!url ? null : isPath(url) ? origin + url : url)
  return {
    file,
    link: (href) => {
      const to = href?.trim()
      if (!to || to.startsWith('#') || to.startsWith('?')) return null
      if (!isPath(to)) return outside(to)
      if (to.startsWith('/api/')) return file(to)
      if (own) return `https://${own}${to}`
      // No domain yet: the shared address needs to be told which school.
      return `${origin}/next/school/${encodeURIComponent(school.slug)}?to=${encodeURIComponent(to)}`
    },
  }
}
