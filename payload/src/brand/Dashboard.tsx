import type { AdminViewServerProps } from 'payload'
import { Gutter } from '@payloadcms/ui'
import { DashboardAnalytics } from '@/analytics/DashboardAnalytics'
import { twoFactorPending } from '@/users/two-factor-rules'
import { selectedSchool } from './school'
import { Welcome } from './Welcome'

/*
 * The admin dashboard: the welcome, then the school's website numbers. It
 * replaces Payload's own, whose collection cards repeated the left menu.
 */
export async function Dashboard({ initPageResult }: AdminViewServerProps) {
  const { req, cookies } = initPageResult
  if (!req.user || twoFactorPending(req.user)) return null
  const school = await selectedSchool(req, cookies)
  return (
    <Gutter className="dashboard">
      <Welcome payload={req.payload} user={req.user} school={school} />
      {school && <DashboardAnalytics payload={req.payload} user={req.user} school={school} />}
    </Gutter>
  )
}
