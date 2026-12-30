import type { Payload } from 'payload'
import { Suspense } from 'react'
import type { School } from '@/payload-types'
import { schoolSiteUrl } from '@/brand/school'
import { loadSchoolReport } from './load'
import { Report } from './Report'

const DAYS = 28

/**
 * The dashboard's website numbers. Google can take a few seconds to answer, so
 * the rest of the dashboard is sent first and the numbers follow when ready.
 */
export function DashboardAnalytics(props: { payload: Payload; user: any; school: School }) {
  return (
    <section className="b61-an b61-an--dash" aria-labelledby="b61-an-title">
      <header className="b61-an__head">
        <div>
          <h2 id="b61-an-title">Website analytics</h2>
          <p className="b61-an__sub">Last {DAYS} days, compared with the {DAYS} days before</p>
        </div>
        <a href={`/admin/analytics?days=${DAYS}`}>See all analytics</a>
      </header>
      <Suspense key={props.school.id} fallback={<Loading />}>
        <Numbers {...props} />
      </Suspense>
    </section>
  )
}

async function Numbers({ payload, user, school }: { payload: Payload; user: any; school: School }) {
  const { report, problem, failed } = await loadSchoolReport(payload, user, school, DAYS)
  return (
    <>
      {problem && <p className={`b61-an__problem${failed ? ' is-error' : ''}`}>{problem}</p>}
      {report && <Report report={report} site={schoolSiteUrl(school)} short />}
    </>
  )
}

/** Holds the space the numbers will fill, so the page doesn't jump. */
function Loading() {
  return (
    <div role="status">
      <span className="b61-an__sr">Loading website numbers</span>
      <div className="b61-an__cards" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="b61-an__card b61-an__wait" />
        ))}
      </div>
      <div className="b61-an__panel b61-an__wait b61-an__wait--chart" aria-hidden="true" />
    </div>
  )
}
