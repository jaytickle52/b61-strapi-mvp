import { twoFactorPending } from '@/users/two-factor-rules'
import type { AdminViewServerProps } from 'payload'
import { DefaultTemplate } from '@payloadcms/next/templates'
import { redirect } from 'next/navigation'
import { Gutter } from '@payloadcms/ui'
import { canPublishAt } from '@/access'
import { selectedSchool, schoolSiteUrl } from '@/brand/school'
import { loadSchoolReport } from './load'
import { Report } from './Report'
import { PERIODS, toPeriod, type Period, type SchoolReport } from './report'
import { StepNav } from './StepNav'

/*
 * Admin > Analytics: the selected school's website numbers from Google
 * Analytics, plus form answers from this site's own database.
 */
export async function AnalyticsView({ initPageResult, params, searchParams }: AdminViewServerProps) {
  const { req, visibleEntities, permissions, locale, cookies } = initPageResult
  if (!req.user) redirect('/admin/login?redirect=%2Fadmin%2Fanalytics')
  // Owing a two-factor code: the editor's own redirect takes them to the right page.
  if (twoFactorPending(req.user)) redirect('/admin')
  const days = toPeriod(searchParams?.days)
  const school = await selectedSchool(req, cookies)

  return (
    <DefaultTemplate
      i18n={req.i18n}
      locale={locale}
      params={params}
      payload={req.payload}
      permissions={permissions}
      searchParams={searchParams}
      user={req.user}
      visibleEntities={visibleEntities}
    >
      <StepNav />
      <Gutter>
        <div className="b61-an">
          <header className="b61-an__head">
            <div>
              <h1>Website analytics</h1>
              {school && <p className="b61-an__sub">{school.name}</p>}
            </div>
            <nav className="b61-an__periods" aria-label="Time period">
              {PERIODS.map((p) => (
                <a key={p} href={`/admin/analytics?days=${p}`} className={p === days ? 'is-on' : undefined} aria-current={p === days ? 'page' : undefined}>
                  Last {p} days
                </a>
              ))}
            </nav>
          </header>
          {school ? <Body req={req} school={school} days={days} /> : <p>Pick a school in the School menu to see its numbers.</p>}
        </div>
      </Gutter>
    </DefaultTemplate>
  )
}

async function Body({ req, school, days }: { req: any; school: any; days: Period }) {
  const [loaded, forms] = await Promise.all([
    loadSchoolReport(req.payload, req.user, school, days),
    canPublishAt(req.user, school.id) ? formAnswers(req, school.id, days) : null,
  ])
  const { report, problem, failed, demo } = loaded

  return (
    <>
      {problem && <p className={`b61-an__problem${failed ? ' is-error' : ''}`}>{problem}</p>}
      {report && <Report report={report} site={schoolSiteUrl(school)} />}
      {forms && <Forms forms={forms} days={days} />}
      <Popups events={report?.popups} byPopup={forms?.byPopup} days={days} />
      {report && !demo && (
        <p className="b61-an__foot">
          Visitor numbers from Google Analytics, through yesterday, compared with the {days} days before. Updated about once an hour.
        </p>
      )}
    </>
  )
}

const n = (v: number) => Math.round(v).toLocaleString('en-US')

type FormCount = { id: string | number; title: string; count: number }
type FormStats = { total: number; byForm: FormCount[]; byPopup: FormCount[] }

async function formAnswers(req: any, schoolId: number | string, days: Period): Promise<FormStats> {
  const since = new Date(Date.now() - days * 86_400_000).toISOString()
  const res = await req.payload.find({
    collection: 'form-submissions',
    where: { and: [{ school: { equals: schoolId } }, { createdAt: { greater_than_equal: since } }] },
    depth: 1,
    limit: 5000,
    pagination: false,
    select: { form: true, fromAnnouncement: true },
    overrideAccess: true,
  })
  const count = (list: any[], fallback: string) => {
    const map = new Map<string, FormCount>()
    for (const ref of list) {
      const id = typeof ref === 'object' && ref ? ref.id : ref
      const key = String(id ?? 'none')
      const row = map.get(key) ?? { id: id ?? key, title: (typeof ref === 'object' && ref?.title) || fallback, count: 0 }
      row.count++
      map.set(key, row)
    }
    return [...map.values()].sort((a, b) => b.count - a.count)
  }
  const docs = res.docs as any[]
  return {
    total: docs.length,
    byForm: count(docs.map((d) => d.form), 'Form'),
    // Answers sent from a form inside a pop-up announcement, by pop-up.
    byPopup: count(docs.filter((d) => d.fromAnnouncement).map((d) => d.fromAnnouncement), 'Pop-up'),
  }
}

/**
 * Pop-ups: how often they were shown, clicked and closed (from Google
 * Analytics: the site sends popup_view / popup_click / popup_close) and the
 * form answers sent from inside each one (this site's database).
 */
function Popups({ events, byPopup, days }: { events?: SchoolReport['popups']; byPopup?: FormCount[]; days: Period }) {
  const hasEvents = Boolean(events && (events.views || events.clicks || events.closes))
  if (!hasEvents && !byPopup?.length) return null
  const rate = events && events.views ? Math.round((events.clicks / events.views) * 100) : null
  return (
    <section className="b61-an__panel">
      <h2>Pop-ups in the last {days} days</h2>
      {hasEvents && events && (
        <p className="b61-an__lead">
          Shown <strong>{n(events.views)}</strong> {events.views === 1 ? 'time' : 'times'}, button clicked <strong>{n(events.clicks)}</strong>
          {rate != null ? ` (${rate}%)` : ''}, closed <strong>{n(events.closes)}</strong>.
        </p>
      )}
      {byPopup && byPopup.length > 0 && (
        <>
          <p className="b61-an__lead">Form answers sent from a pop-up:</p>
          <ul className="b61-an__list">
            {byPopup.map((p) => (
              <li key={String(p.id)}>
                <a href={`/admin/collections/announcements/${p.id}`}>{p.title}</a>
                <strong>{n(p.count)}</strong>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function Forms({ forms, days }: { forms: FormStats; days: Period }) {
  return (
    <section className="b61-an__panel">
      <h2>Form answers in the last {days} days</h2>
      <p className="b61-an__lead">
        <strong>{n(forms.total)}</strong> {forms.total === 1 ? 'answer' : 'answers'} from this website&apos;s forms.{' '}
        <a href="/admin/collections/form-submissions">See them all</a>
      </p>
      {forms.byForm.length > 0 && (
        <ul className="b61-an__list">
          {forms.byForm.map((f) => (
            <li key={String(f.id)}>
              <span>{f.title}</span>
              <strong>{n(f.count)}</strong>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
