'use client'
import { Link } from '@payloadcms/ui'
import { usePathname } from 'next/navigation'

const LINKS = [
  { href: '/admin', label: 'Your review', on: (p: string) => p === '/admin' || p.startsWith('/admin/collections/pages') },
  { href: '/admin/collections/media', label: 'Photos', on: (p: string) => p.startsWith('/admin/collections/media') },
  { href: '/admin/collections/staff', label: 'Staff', on: (p: string) => p.startsWith('/admin/collections/staff') },
]

export function ReviewLinks() {
  const path = (usePathname() ?? '').replace(/\/$/, '')
  return (
    <div className="b61-review-links">
      {LINKS.map((l) => (
        <Link key={l.href} href={l.href} className={l.on(path) ? 'is-on' : undefined} aria-current={path === l.href ? 'page' : undefined} prefetch={false}>
          {l.label}
        </Link>
      ))}
      <p>News, events, announcements and visitor numbers open up when your site goes live.</p>
    </div>
  )
}
