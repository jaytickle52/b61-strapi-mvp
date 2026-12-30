import { change, type SchoolReport } from './report'
import { DailyChart } from './Chart'

const n = (v: number) => Math.round(v).toLocaleString('en-US')
const mmss = (s: number) => `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, '0')}s`

function Delta({ now, before }: { now: number; before: number }) {
  const c = change(now, before)
  if (c == null) return <span className="b61-an__delta">No earlier numbers</span>
  const dir = Math.abs(c) < 0.5 ? 'flat' : c > 0 ? 'up' : 'down'
  const word = dir === 'flat' ? 'About the same' : `${dir === 'up' ? 'Up' : 'Down'} ${Math.abs(Math.round(c))}%`
  return <span className={`b61-an__delta is-${dir}`}>{word}</span>
}

/** The report's numbers, chart and lists. `short` is the dashboard's version: fewer pages, no AI or device lists. */
export function Report({ report, site, short = false }: { report: SchoolReport; site: string; short?: boolean }) {
  const { current: c, previous: p } = report
  const cards = [
    { label: 'Visitors', value: n(c.visitors), now: c.visitors, before: p.visitors, help: 'Different people who came to the site' },
    { label: 'Visits', value: n(c.visits), now: c.visits, before: p.visits, help: 'Times someone came to the site' },
    { label: 'Pages viewed', value: n(c.pageViews), now: c.pageViews, before: p.pageViews, help: 'Every page opened' },
    { label: 'Average visit', value: mmss(c.avgVisitSeconds), now: c.avgVisitSeconds, before: p.avgVisitSeconds, help: 'How long a visit lasts' },
  ]
  const maxSource = Math.max(1, ...report.sources.map((s) => s.visits))
  const totalDevices = Math.max(1, report.devices.reduce((a, d) => a + d.visitors, 0))
  const topPages = short ? report.topPages.slice(0, 6) : report.topPages
  const origin = site.startsWith('http') ? site : ''

  return (
    <>
      <div className="b61-an__cards">
        {cards.map((k) => (
          <div key={k.label} className="b61-an__card">
            <span className="b61-an__label">{k.label}</span>
            <strong className="b61-an__value">{k.value}</strong>
            <Delta now={k.now} before={k.before} />
            <span className="b61-an__help">{k.help}</span>
          </div>
        ))}
      </div>

      <section className="b61-an__panel">
        <h2>Visitors each day</h2>
        <DailyChart data={report.daily} />
      </section>

      <div className="b61-an__grid">
        <section className="b61-an__panel">
          <h2>Most viewed pages</h2>
          {topPages.length ? (
            <table className="b61-an__table">
              <thead>
                <tr>
                  <th scope="col">Page</th>
                  <th scope="col" className="is-num">Views</th>
                </tr>
              </thead>
              <tbody>
                {topPages.map((pg) => (
                  <tr key={pg.path + pg.title}>
                    <td>
                      {origin ? (
                        <a href={origin + pg.path} target="_blank" rel="noreferrer">
                          {cleanTitle(pg.title) || pg.path}
                        </a>
                      ) : (
                        cleanTitle(pg.title) || pg.path
                      )}
                      <span className="b61-an__path">{pg.path}</span>
                    </td>
                    <td className="is-num">{n(pg.views)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <p className="b61-an__empty">No page views in this period.</p>
          )}
        </section>

        <div>
          <section className="b61-an__panel">
            <h2>How people found the site</h2>
            {report.sources.length ? (
              <ul className="b61-an__bars">
                {report.sources.map((s) => (
                  <li key={s.name}>
                    <span className="b61-an__bar-label">{s.name}</span>
                    <span className="b61-an__bar">
                      <span style={{ width: `${(s.visits / maxSource) * 100}%` }} />
                    </span>
                    <span className="b61-an__bar-num">{n(s.visits)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="b61-an__empty">No visits in this period.</p>
            )}
          </section>
          {!short && (
            <>
              <section className="b61-an__panel">
                <h2>From AI assistants</h2>
                {(report.aiAssistants ?? []).length ? (
                  <ul className="b61-an__bars">
                    {report.aiAssistants.map((s) => (
                      <li key={s.name}>
                        <span className="b61-an__bar-label">{s.name}</span>
                        <span className="b61-an__bar">
                          <span style={{ width: `${(s.visits / Math.max(1, ...report.aiAssistants.map((x) => x.visits))) * 100}%` }} />
                        </span>
                        <span className="b61-an__bar-num">{n(s.visits)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="b61-an__empty">No visits from ChatGPT, Perplexity, Claude, Copilot or Gemini in this period.</p>
                )}
                <p className="b61-an__note">Visits from links in AI answers. Clicks from Google&apos;s AI Overviews count as Google search.</p>
              </section>
              <section className="b61-an__panel">
                <h2>Devices</h2>
                {report.devices.length ? (
                  <ul className="b61-an__bars">
                    {report.devices.map((d) => (
                      <li key={d.name}>
                        <span className="b61-an__bar-label">{d.name}</span>
                        <span className="b61-an__bar">
                          <span style={{ width: `${(d.visitors / totalDevices) * 100}%` }} />
                        </span>
                        <span className="b61-an__bar-num">{Math.round((d.visitors / totalDevices) * 100)}%</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="b61-an__empty">No visitors in this period.</p>
                )}
              </section>
            </>
          )}
        </div>
      </div>
    </>
  )
}

/** "Admissions | Cedar Ridge" → "Admissions" */
const cleanTitle = (t: string) => (t && t !== '(not set)' ? t.split(' | ')[0] : '')
