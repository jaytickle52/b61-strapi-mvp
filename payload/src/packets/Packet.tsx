import Sections from '@/components/Sections'
import { asMedia } from '@/b61/lib/media'
import { resolveMenu } from '@/b61/chrome/resolve'
import { getSettings, siteOrigin, type Page } from '@/lib/data'
import { withChapters } from './chapters'
import PacketBar from './PacketBar'
import PrintButton from './PrintButton'

/*
 * A packet: a page made to replace a designed PDF (tuition and aid, about our
 * school). Built from the same sections as any page, shown like a small book:
 * the school's letterhead, a cover, what's inside, then the chapters, with no
 * site menu. The layout leaves out the header, footer, side buttons and
 * announcements (app/(frontend)/layout.tsx).
 */
export default async function Packet({ page, editable }: { page: Page; editable: boolean }) {
  const [s, origin] = await Promise.all([getSettings(), siteOrigin()])
  // No entrance animations: a packet gets printed, and it should read at once.
  const all = (page.sections ?? []).map((x) => ({ ...x, entrance: 'off' }) as any)
  const hasCover = all[0]?.blockType === 'b61Hero'
  const cover = hasCover ? all.slice(0, 1) : []
  const { chapters, sections } = withChapters(hasCover ? all.slice(1) : all)
  // The next step is the website's own header button (School settings > Header), so there is nothing to set twice.
  const button = resolveMenu(s).button
  const action = button?.href ? { label: button.label, href: button.href, newTab: button.newTab } : null
  const logo = asMedia(s.logo as any)
  const updated = new Date(page.updatedAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: process.env.SCHOOL_TIMEZONE || 'America/New_York' })
  const site = origin.replace(/^https?:\/\//, '')
  return (
    <div className="b61-packet">
      <div className="b61-packet__letterhead">
        {logo?.url && <img src={logo.url} alt="" width={logo.width ?? undefined} height={logo.height ?? undefined} />}
        <p>{s.schoolName}</p>
      </div>
      <PacketBar chapters={chapters} action={action} />
      {hasCover && (
        <div className="b61-packet__cover">
          <Sections sections={cover} editable={editable} />
        </div>
      )}
      <div className="b61-packet__inside">
        {!hasCover && <h1 className="b61-packet__title">{page.title}</h1>}
        {chapters.length > 1 && (
          <nav aria-labelledby="b61-packet-inside">
            <h2 id="b61-packet-inside">What’s inside</h2>
            <ol>
              {chapters.map((c) => (
                <li key={c.id}>
                  <a href={`#${c.id}`}>
                    <span className="b61-packet__name">{c.name}</span>
                    {c.about && <span className="b61-packet__about">{c.about}</span>}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
        )}
      </div>
      <Sections sections={sections} editable={editable} offset={hasCover ? 1 : 0} titled above="none" />
      <footer className="b61-pend b61-surface--dark b61-band--dark">
        <div className="b61-pend__row">
          <div>
            <p className="b61-pend__name">{s.schoolName}</p>
            <address>
              {s.address && <span className="b61-pend__addr">{s.address}</span>}
              {s.phone && <a href={`tel:${s.phone.replace(/[^\d+]/g, '')}`}>{s.phone}</a>}
              {s.email && <a href={`mailto:${s.email}`}>{s.email}</a>}
              <a href="/">{site}</a>
            </address>
          </div>
          <div className="b61-pend__side">
            <PrintButton />
            <p>
              Updated {updated}
            </p>
            <p className="b61-pend__latest">
              The latest version is always at {site}/{page.slug}
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}
