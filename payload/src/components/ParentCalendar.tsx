import { eventWhen, formatDate, getParentFeed } from '@/lib/data'

function Badge({ audience }: { audience: string }) {
  return audience === 'parents' ? (
    <span className="rounded-full bg-accent/25 px-2.5 py-0.5 text-xs font-semibold text-ink">Parents only</span>
  ) : (
    <span className="rounded-full bg-paper-muted px-2.5 py-0.5 text-xs font-semibold text-ink-soft">Public</span>
  )
}

/** Events and news for signed-in parents, parents-only items included. Render only after the password check. */
export default async function ParentCalendar() {
  const { events, news } = await getParentFeed()
  return (
    <div className="b61-wrap b61-wrap--band grid gap-12 lg:grid-cols-2">
      <section aria-labelledby="feed-events">
        <h2 id="feed-events" className="mb-5 text-2xl">Coming up</h2>
        <ul className="space-y-4">
          {events.map((e) => (
            <li key={e.id} className="b61-feedcard">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-brand">{eventWhen(e)}</span>
                <Badge audience={e.audience} />
              </div>
              <p className="font-heading text-lg">{e.title}</p>
              {e.location && <p className="soft text-sm">{e.location}</p>}
              {e.summary && <p className="mt-2 text-[0.95rem]">{e.summary}</p>}
            </li>
          ))}
          {events.length === 0 && <li className="soft">Nothing on the calendar yet.</li>}
        </ul>
      </section>
      <section aria-labelledby="feed-news">
        <h2 id="feed-news" className="mb-5 text-2xl">Updates</h2>
        <ul className="space-y-4">
          {news.map((n) => (
            <li key={n.id} className="b61-feedcard">
              <div className="mb-2 flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-brand">{formatDate(n.date)}</span>
                <Badge audience={n.audience} />
              </div>
              <p className="font-heading text-lg">{n.title}</p>
              {n.summary && <p className="mt-2 text-[0.95rem]">{n.summary}</p>}
            </li>
          ))}
          {news.length === 0 && <li className="soft">No updates yet.</li>}
        </ul>
      </section>
    </div>
  )
}
