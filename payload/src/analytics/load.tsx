import type { Payload } from 'payload'
import type { School } from '@/payload-types'
import { isB61Admin } from '@/access'
import { GAError, serviceAccountEmail } from './ga'
import { schoolReport, type Period, type SchoolReport } from './report'
import { DEMO_SLUGS, sampleReport } from './sample'

export type LoadedReport = {
  report: SchoolReport | null
  /** Why there are no numbers (or that they're samples), in words for this person. */
  problem: React.ReactNode
  /** Something broke, rather than isn't set up yet. */
  failed: boolean
  demo: boolean
}

/** A school's numbers, or what to say instead. For the Analytics page and the dashboard. */
export async function loadSchoolReport(payload: Payload, user: any, school: School, days: Period): Promise<LoadedReport> {
  const settings = (
    await payload.find({ collection: 'school-settings', where: { school: { equals: school.id } }, limit: 1, depth: 0, overrideAccess: true })
  ).docs[0] as any
  const propertyId: string | undefined = settings?.gaPropertyId?.trim() || undefined
  const admin = isB61Admin(user)
  const none = { report: null, failed: false, demo: false }

  if (!propertyId && !school.domains?.length && DEMO_SLUGS.includes(school.slug)) {
    return {
      report: sampleReport(days),
      problem: <>Sample numbers: {school.name} is a demo school with no Google Analytics, so these figures are made up to show how this page looks.</>,
      failed: false,
      demo: true,
    }
  }
  if (!propertyId) {
    return {
      ...none,
      problem: admin ? (
        <>
          No Google Analytics property is set for {school.name}. Add it in <a href="/admin/collections/school-settings">School settings</a> &gt; Analytics.
        </>
      ) : (
        <>Google Analytics isn&apos;t connected for this school yet. Banner 61 will set it up.</>
      ),
    }
  }
  if (!serviceAccountEmail()) {
    return {
      ...none,
      problem: admin ? (
        <>The Banner 61 Google service account isn&apos;t connected: add GA_SERVICE_ACCOUNT_JSON in Vercel.</>
      ) : (
        <>Analytics isn&apos;t switched on yet. Banner 61 will set it up.</>
      ),
    }
  }
  try {
    return { report: await schoolReport(propertyId, days), problem: null, failed: false, demo: false }
  } catch (e) {
    const kind = e instanceof GAError ? e.kind : 'other'
    console.error('[analytics]', school.slug, (e as Error)?.message)
    return {
      ...none,
      failed: true,
      problem:
        kind === 'no-access' && admin ? (
          <>
            Google says the Banner 61 account can&apos;t read property {propertyId}. In that property&apos;s Admin &gt; Property access management, add{' '}
            <strong>{serviceAccountEmail()}</strong> as a Viewer.
          </>
        ) : kind === 'bad-property' && admin ? (
          <>Google doesn&apos;t recognise property {propertyId}. Check the number in School settings &gt; Analytics.</>
        ) : (
          <>The numbers couldn&apos;t be loaded from Google Analytics just now. Try again in a few minutes.</>
        ),
    }
  }
}
